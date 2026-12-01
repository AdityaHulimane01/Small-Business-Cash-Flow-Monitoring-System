from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text, func
from typing import List, Dict, Any
from decimal import Decimal
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Invoice, Bill, Payment, Party, EntityAlias, InvoiceAuditLog
from schemas import (
    DashboardSummaryOut,
    AgingBucketItem,
    MonthlyCashflowItem,
    CumulativeCashflowItem,
    ExpenseCategoryItem,
    PaymentMethodItem,
    PartyExposureItem,
    TopPartiesOut,
    RiskMatrixItem,
    ResolutionMethodItem,
    ConfidenceBucketItem,
    PipelineQualityOut,
)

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

@router.get("/cumulative-cashflow", response_model=List[CumulativeCashflowItem])
def get_cumulative_cashflow(db: Session = Depends(get_db)):
    """
    Uses PostgreSQL window functions to compute cumulative inflows, outflows,
    and running net liquidity trajectory across months.
    """
    rows = db.execute(text("""
        SELECT
            month_key,
            cash_inflow,
            cash_outflow,
            net_cashflow,
            SUM(cash_inflow) OVER (ORDER BY month_key ASC) AS cumulative_inflow,
            SUM(cash_outflow) OVER (ORDER BY month_key ASC) AS cumulative_outflow,
            SUM(net_cashflow) OVER (ORDER BY month_key ASC) AS cumulative_net
        FROM view_monthly_cashflow
        ORDER BY month_key ASC;
    """)).fetchall()

    return [
        CumulativeCashflowItem(
            month=r[0],
            inflow=Decimal(str(r[1])),
            outflow=Decimal(str(r[2])),
            net=Decimal(str(r[3])),
            cumulative_inflow=Decimal(str(r[4])),
            cumulative_outflow=Decimal(str(r[5])),
            cumulative_net=Decimal(str(r[6])),
        )
        for r in rows
    ]

@router.get("/expense-categories", response_model=List[ExpenseCategoryItem])
def get_expense_categories(db: Session = Depends(get_db)):
    """
    Breaks down supplier bills (payables) by expense category.
    """
    rows = db.execute(text("""
        SELECT
            COALESCE(NULLIF(TRIM(category), ''), 'UNCATEGORIZED') AS category,
            COALESCE(SUM(total_amount), 0) AS total_amount,
            COALESCE(SUM(paid_amount), 0) AS paid_amount,
            COALESCE(SUM(total_amount - paid_amount), 0) AS unpaid_amount,
            COUNT(*) AS bill_count
        FROM bills
        GROUP BY 1
        ORDER BY total_amount DESC;
    """)).fetchall()

    return [
        ExpenseCategoryItem(
            category=r[0],
            total_amount=Decimal(str(r[1])),
            paid_amount=Decimal(str(r[2])),
            unpaid_amount=Decimal(str(r[3])),
            bill_count=r[4],
        )
        for r in rows
    ]

@router.get("/payment-methods", response_model=List[PaymentMethodItem])
def get_payment_methods(db: Session = Depends(get_db)):
    """
    Aggregates reconciled inflows and outflows by payment channel / method.
    """
    rows = db.execute(text("""
        SELECT
            COALESCE(NULLIF(TRIM(payment_method), ''), 'OTHER') AS method,
            COALESCE(SUM(CASE WHEN payment_type = 'INFLOW' THEN amount ELSE 0 END), 0) AS inflow_amount,
            COALESCE(SUM(CASE WHEN payment_type = 'OUTFLOW' THEN amount ELSE 0 END), 0) AS outflow_amount,
            COALESCE(SUM(amount), 0) AS total_amount,
            COUNT(*) AS tx_count
        FROM payments
        GROUP BY 1
        ORDER BY total_amount DESC;
    """)).fetchall()

    return [
        PaymentMethodItem(
            method=r[0],
            inflow_amount=Decimal(str(r[1])),
            outflow_amount=Decimal(str(r[2])),
            total_amount=Decimal(str(r[3])),
            tx_count=r[4],
        )
        for r in rows
    ]

@router.get("/top-parties", response_model=TopPartiesOut)
def get_top_parties(limit: int = 8, db: Session = Depends(get_db)):
    """
    Returns top customers (receivables exposure) and top vendors (payables exposure)
    with paid vs outstanding breakdown.
    """
    cust_rows = db.execute(text("""
        SELECT
            party_id,
            customer_name,
            COALESCE(SUM(total_amount), 0) AS total_amount,
            COALESCE(SUM(paid_amount), 0) AS paid_amount,
            COALESCE(SUM(balance_due), 0) AS balance_due,
            COUNT(*) AS doc_count,
            COUNT(CASE WHEN aging_bucket != 'Current (Not Due)' AND aging_bucket != 'Paid' AND balance_due > 0 THEN 1 END) AS overdue_count
        FROM view_ar_aging
        GROUP BY party_id, customer_name
        ORDER BY total_amount DESC
        LIMIT :limit;
    """), {"limit": limit}).fetchall()

    vend_rows = db.execute(text("""
        SELECT
            party_id,
            vendor_name,
            COALESCE(SUM(total_amount), 0) AS total_amount,
            COALESCE(SUM(paid_amount), 0) AS paid_amount,
            COALESCE(SUM(balance_due), 0) AS balance_due,
            COUNT(*) AS doc_count,
            COUNT(CASE WHEN aging_bucket != 'Current (Not Due)' AND aging_bucket != 'Paid' AND balance_due > 0 THEN 1 END) AS overdue_count
        FROM view_ap_aging
        GROUP BY party_id, vendor_name
        ORDER BY total_amount DESC
        LIMIT :limit;
    """), {"limit": limit}).fetchall()

    return TopPartiesOut(
        customers=[
            PartyExposureItem(
                party_id=r[0],
                party_name=r[1],
                total_amount=Decimal(str(r[2])),
                paid_amount=Decimal(str(r[3])),
                balance_due=Decimal(str(r[4])),
                doc_count=r[5],
                overdue_count=r[6],
            )
            for r in cust_rows
        ],
        vendors=[
            PartyExposureItem(
                party_id=r[0],
                party_name=r[1],
                total_amount=Decimal(str(r[2])),
                paid_amount=Decimal(str(r[3])),
                balance_due=Decimal(str(r[4])),
                doc_count=r[5],
                overdue_count=r[6],
            )
            for r in vend_rows
        ],
    )

@router.get("/ar-risk-matrix", response_model=List[RiskMatrixItem])
def get_ar_risk_matrix(db: Session = Depends(get_db)):
    """
    Returns individual unpaid customer invoices for Scatter/Bubble risk analysis
    (Days Overdue vs. Balance Due vs. Total Invoice Value).
    """
    rows = db.execute(text("""
        SELECT
            invoice_id,
            invoice_number,
            customer_name,
            days_overdue,
            balance_due,
            total_amount,
            aging_bucket
        FROM view_ar_aging
        WHERE balance_due > 0
        ORDER BY days_overdue DESC, balance_due DESC;
    """)).fetchall()

    return [
        RiskMatrixItem(
            invoice_id=r[0],
            invoice_number=r[1],
            customer_name=r[2],
            days_overdue=int(r[3] or 0),
            balance_due=Decimal(str(r[4])),
            total_amount=Decimal(str(r[5])),
            aging_bucket=r[6],
        )
        for r in rows
    ]

@router.get("/pipeline-quality", response_model=PipelineQualityOut)
def get_pipeline_quality(db: Session = Depends(get_db)):
    """
    Returns Data Engineering pipeline metrics: entity normalization method distribution
    and fuzzy match confidence score histogram.
    """
    total_parties = db.query(Party).count()
    total_aliases = db.query(EntityAlias).count()
    duplicates_caught = db.query(Invoice).filter(Invoice.is_duplicate == True).count()

    method_rows = db.execute(text("""
        SELECT
            COALESCE(match_method, 'EXACT') AS method,
            COUNT(*) AS cnt,
            COALESCE(AVG(confidence_score), 1.0) AS avg_conf
        FROM entity_aliases
        GROUP BY 1
        ORDER BY cnt DESC;
    """)).fetchall()

    conf_rows = db.execute(text("""
        SELECT
            CASE
                WHEN confidence_score >= 0.99 THEN '100% (Exact)'
                WHEN confidence_score >= 0.90 THEN '90-99%'
                WHEN confidence_score >= 0.85 THEN '85-89%'
                WHEN confidence_score >= 0.80 THEN '80-84%'
                ELSE '<80%'
            END AS range_label,
            COUNT(*) AS cnt
        FROM entity_aliases
        GROUP BY 1
        ORDER BY MIN(confidence_score) ASC;
    """)).fetchall()

    return PipelineQualityOut(
        total_parties=total_parties,
        total_aliases=total_aliases,
        duplicates_caught=duplicates_caught,
        resolution_breakdown=[
            ResolutionMethodItem(
                method=r[0],
                count=r[1],
                avg_confidence=round(float(r[2]) * 100, 1),
            )
            for r in method_rows
        ],
        confidence_histogram=[
            ConfidenceBucketItem(range_label=r[0], count=r[1])
            for r in conf_rows
        ],
    )
