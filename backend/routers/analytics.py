from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text, func
from typing import List, Dict, Any
from decimal import Decimal
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Invoice, Bill, Payment, Party, InvoiceAuditLog
from schemas import DashboardSummaryOut, AgingBucketItem, MonthlyCashflowItem

router = APIRouter(prefix="/api/analytics", tags=["Analytics & KPIs"])

@router.get("/summary", response_model=DashboardSummaryOut)
def get_dashboard_summary(db: Session = Depends(get_db)):
    """
    Computes real-time executive cash flow KPIs:
    - Total Receivables & Overdue Receivables
    - Total Payables & Overdue Payables
    - Net Working Capital / Cash Position
    - Normalization and Duplicate counts
    """
    # Active (non-duplicate) receivables
    ar_query = db.execute(text("""
        SELECT 
            COALESCE(SUM(balance_due), 0) AS total_ar,
            COALESCE(SUM(CASE WHEN aging_bucket != 'Current (Not Due)' AND aging_bucket != 'Paid' THEN balance_due ELSE 0 END), 0) AS overdue_ar,
            COUNT(CASE WHEN balance_due > 0 THEN 1 END) AS active_invoices,
            COUNT(CASE WHEN aging_bucket != 'Current (Not Due)' AND aging_bucket != 'Paid' AND balance_due > 0 THEN 1 END) AS overdue_invoices
        FROM view_ar_aging;
    """)).mappings().first()

    # Active payables
    ap_query = db.execute(text("""
        SELECT 
            COALESCE(SUM(balance_due), 0) AS total_ap,
            COALESCE(SUM(CASE WHEN aging_bucket != 'Current (Not Due)' AND aging_bucket != 'Paid' THEN balance_due ELSE 0 END), 0) AS overdue_ap,
            COUNT(CASE WHEN balance_due > 0 THEN 1 END) AS active_bills,
            COUNT(CASE WHEN aging_bucket != 'Current (Not Due)' AND aging_bucket != 'Paid' AND balance_due > 0 THEN 1 END) AS overdue_bills
        FROM view_ap_aging;
    """)).mappings().first()

    total_ar = Decimal(str(ar_query["total_ar"]))
    overdue_ar = Decimal(str(ar_query["overdue_ar"]))
    total_ap = Decimal(str(ap_query["total_ap"]))
    overdue_ap = Decimal(str(ap_query["overdue_ap"]))
    net_position = total_ar - total_ap

    parties_count = db.query(Party).count()
    duplicates_count = db.query(Invoice).filter(Invoice.is_duplicate == True).count()

    return DashboardSummaryOut(
        total_receivables=total_ar,
        total_overdue_receivables=overdue_ar,
        total_payables=total_ap,
        total_overdue_payables=overdue_ap,
        net_position=net_position,
        active_invoices_count=ar_query["active_invoices"],
        overdue_invoices_count=ar_query["overdue_invoices"],
        active_bills_count=ap_query["active_bills"],
        overdue_bills_count=ap_query["overdue_bills"],
        total_normalized_parties=parties_count,
        flagged_duplicates_count=duplicates_count
    )

@router.get("/ar-aging", response_model=List[AgingBucketItem])
def get_ar_aging_buckets(db: Session = Depends(get_db)):
    """
    Accounts Receivable Aging Breakdown by standard intervals:
    Current, 1-30 Days, 31-60 Days, 61-90 Days, 90+ Days.
    """
    rows = db.execute(text("""
        SELECT 
            aging_bucket,
            COALESCE(SUM(balance_due), 0) AS total_amount,
            COUNT(*) AS invoice_count
        FROM view_ar_aging
        WHERE balance_due > 0
        GROUP BY aging_bucket
        ORDER BY 
            CASE aging_bucket
                WHEN 'Current (Not Due)' THEN 1
                WHEN '1-30 Days Overdue' THEN 2
                WHEN '31-60 Days Overdue' THEN 3
                WHEN '61-90 Days Overdue' THEN 4
                WHEN '90+ Days Overdue' THEN 5
                ELSE 6
            END;
    """)).fetchall()

    return [
        AgingBucketItem(bucket=r[0], amount=Decimal(str(r[1])), count=r[2])
        for r in rows
    ]

@router.get("/ap-aging", response_model=List[AgingBucketItem])
def get_ap_aging_buckets(db: Session = Depends(get_db)):
    """
    Accounts Payable Aging Breakdown by standard intervals:
    Current, 1-30 Days, 31-60 Days, 61-90 Days, 90+ Days.
    """
    rows = db.execute(text("""
        SELECT 
            aging_bucket,
            COALESCE(SUM(balance_due), 0) AS total_amount,
            COUNT(*) AS bill_count
        FROM view_ap_aging
        WHERE balance_due > 0
        GROUP BY aging_bucket
        ORDER BY 
            CASE aging_bucket
                WHEN 'Current (Not Due)' THEN 1
                WHEN '1-30 Days Overdue' THEN 2
                WHEN '31-60 Days Overdue' THEN 3
                WHEN '61-90 Days Overdue' THEN 4
                WHEN '90+ Days Overdue' THEN 5
                ELSE 6
            END;
    """)).fetchall()

    return [
        AgingBucketItem(bucket=r[0], amount=Decimal(str(r[1])), count=r[2])
        for r in rows
    ]

@router.get("/monthly-cashflow", response_model=List[MonthlyCashflowItem])
def get_monthly_cashflow_trend(db: Session = Depends(get_db)):
    """
    Summarizes Monthly Cash Inflow vs Outflow & Net Cashflow from analytical view.
    """
    rows = db.execute(text("""
        SELECT month_key, cash_inflow, cash_outflow, net_cashflow
        FROM view_monthly_cashflow
        ORDER BY month_key ASC;
    """)).fetchall()

    return [
        MonthlyCashflowItem(
            month=r[0],
            inflow=Decimal(str(r[1])),
            outflow=Decimal(str(r[2])),
            net=Decimal(str(r[3]))
        )
        for r in rows
    ]
