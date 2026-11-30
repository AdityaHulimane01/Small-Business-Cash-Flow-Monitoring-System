import os
import csv
from datetime import datetime, date
from decimal import Decimal
from typing import Dict, Any
from sqlalchemy.orm import Session
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from models import Party, Invoice, Bill, Payment, InvoiceAuditLog, EntityAlias
from services.normalizer import resolve_or_create_party

def parse_date(date_str: str) -> date:
    return datetime.strptime(date_str.strip(), "%Y-%m-%d").date()

def run_full_etl(db: Session, data_dir: str = None) -> Dict[str, Any]:
    """
    Executes the end-to-end Data Engineering pipeline:
    1. Ingests and normalizes raw invoices (with duplicate detection).
    2. Ingests and normalizes supplier bills.
    3. Ingests cash transactions (receipts & payments) and reconciles balances and status.
    4. Generates comprehensive audit trail records.
    """
    if data_dir is None:
        data_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "raw")

    stats = {
        "invoices_processed": 0,
        "duplicates_detected": 0,
        "bills_processed": 0,
        "payments_processed": 0,
        "parties_normalized": 0,
        "audit_logs_created": 0,
        "errors": []
    }

    invoices_file = os.path.join(data_dir, "raw_invoices.csv")
    bills_file = os.path.join(data_dir, "raw_supplier_bills.csv")
    payments_file = os.path.join(data_dir, "raw_payments_receipts.csv")

    today = date.today()

    # -------------------------------------------------------------
    # 1. Ingest Invoices
    # -------------------------------------------------------------
    if os.path.exists(invoices_file):
        with open(invoices_file, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            seen_invoice_numbers = set()

            # Pre-load existing invoice numbers from DB to catch cross-batch duplicates
            existing_inv_numbers = {
                r[0] for r in db.query(Invoice.invoice_number).all()
            }

            for row in reader:
                try:
                    inv_num = row["invoice_number"].strip()
                    raw_customer = row["customer_name"].strip()
                    issue_dt = parse_date(row["issue_date"])
                    due_dt = parse_date(row["due_date"])
                    amt = Decimal(row["amount"].strip())
                    notes = row.get("notes", "")

                    # Normalize Customer Entity
                    party, conf, method = resolve_or_create_party(
                        db=db, 
                        raw_name=raw_customer, 
                        entity_type="CUSTOMER",
                        source_file="raw_invoices.csv"
                    )

                    # Duplicate detection logic
                    is_dup = False
                    dup_of = None
                    if inv_num in seen_invoice_numbers or inv_num in existing_inv_numbers:
                        is_dup = True
                        dup_of = inv_num
                        stats["duplicates_detected"] += 1

                    # Determine initial status
                    if is_dup:
                        initial_status = "DRAFT"
                    elif due_dt < today:
                        initial_status = "OVERDUE"
                    else:
                        initial_status = "SENT"

                    invoice = Invoice(
                        invoice_number=inv_num,
                        party_id=party.id,
                        issue_date=issue_dt,
                        due_date=due_dt,
                        total_amount=amt,
                        paid_amount=Decimal("0.00"),
                        status=initial_status,
                        is_duplicate=is_dup,
                        duplicate_of=dup_of,
                        notes=notes
                    )
                    db.add(invoice)
                    db.flush()

                    # Audit Trail: Record Invoice Creation
                    audit = InvoiceAuditLog(
                        invoice_id=invoice.id,
                        event_type="CREATED",
                        action_by="ETL_PIPELINE",
                        new_status=initial_status,
                        amount_change=amt,
                        details=f"Ingested from raw_invoices.csv. Customer normalized from '{raw_customer}' to '{party.name}' ({method}, confidence {int(conf*100)}%)."
                    )
                    db.add(audit)

                    if is_dup:
                        audit_dup = InvoiceAuditLog(
                            invoice_id=invoice.id,
                            event_type="DUPLICATE_FLAGGED",
                            action_by="ETL_PIPELINE",
                            old_status=initial_status,
                            new_status=initial_status,
                            details=f"DUPLICATE WARNING: Invoice number '{inv_num}' already exists in records. Flagged for review."
                        )
                        db.add(audit_dup)

                    seen_invoice_numbers.add(inv_num)
                    stats["invoices_processed"] += 1
                except Exception as e:
                    stats["errors"].append(f"Invoice Row Error: {str(e)}")

        db.commit()

    # -------------------------------------------------------------
    # 2. Ingest Supplier Bills
    # -------------------------------------------------------------
    if os.path.exists(bills_file):
        with open(bills_file, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                try:
                    bill_num = row["bill_number"].strip()
                    raw_vendor = row["vendor_name"].strip()
                    issue_dt = parse_date(row["issue_date"])
                    due_dt = parse_date(row["due_date"])
                    amt = Decimal(row["amount"].strip())
                    category = row.get("category", "OPERATIONS").strip()
                    notes = row.get("notes", "")

                    # Normalize Vendor Entity
                    party, conf, method = resolve_or_create_party(
                        db=db,
                        raw_name=raw_vendor,
                        entity_type="VENDOR",
                        source_file="raw_supplier_bills.csv"
                    )

                    status = "OVERDUE" if due_dt < today else "UNPAID"

                    bill = Bill(
                        bill_number=bill_num,
                        party_id=party.id,
                        issue_date=issue_dt,
                        due_date=due_dt,
                        total_amount=amt,
                        paid_amount=Decimal("0.00"),
                        category=category,
                        status=status,
                        notes=notes
                    )
                    db.add(bill)
                    stats["bills_processed"] += 1
                except Exception as e:
                    stats["errors"].append(f"Bill Row Error: {str(e)}")

        db.commit()

    # -------------------------------------------------------------
    # 3. Ingest Payments, Receipts & Reconcile Balances + Audit Trail
    # -------------------------------------------------------------
    if os.path.exists(payments_file):
        with open(payments_file, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                try:
                    txn_type = row["transaction_type"].strip().upper()
                    ref_doc = row["reference_doc"].strip()
                    party_raw = row["party_name"].strip()
                    amt = Decimal(row["amount"].strip())
                    pay_date = parse_date(row["payment_date"])
                    method = row.get("payment_method", "BANK_TRANSFER").strip()
                    ref_no = row.get("reference_no", "").strip()
                    notes = row.get("notes", "")

                    if txn_type == "INFLOW":
                        # Customer Payment for Invoice
                        party, _, _ = resolve_or_create_party(db, party_raw, "CUSTOMER", "raw_payments_receipts.csv")
                        
                        # Find matching invoice by invoice_number
                        inv = db.query(Invoice).filter(
                            Invoice.invoice_number == ref_doc,
                            Invoice.is_duplicate == False
                        ).first()

                        invoice_id = inv.id if inv else None

                        payment = Payment(
                            payment_type="INFLOW",
                            party_id=party.id,
                            invoice_id=invoice_id,
                            amount=amt,
                            payment_date=pay_date,
                            payment_method=method,
                            reference_no=ref_no,
                            notes=notes
                        )
                        db.add(payment)

                        # Reconcile invoice balance and status
                        if inv:
                            old_status = inv.status
                            inv.paid_amount = (inv.paid_amount or Decimal("0.00")) + amt
                            
                            if inv.paid_amount >= inv.total_amount:
                                inv.status = "PAID"
                            elif inv.paid_amount > 0:
                                inv.status = "PARTIALLY_PAID"
                            elif inv.due_date < today:
                                inv.status = "OVERDUE"
                            else:
                                inv.status = "SENT"

                            db.add(inv)

                            # Record in Audit Log
                            audit = InvoiceAuditLog(
                                invoice_id=inv.id,
                                event_type="PAYMENT_APPLIED",
                                action_by="ETL_PIPELINE",
                                old_status=old_status,
                                new_status=inv.status,
                                amount_change=amt,
                                details=f"Received cash payment of ${amt:,.2f} via {method} (Ref: {ref_no}). Remaining balance: ${(inv.total_amount - inv.paid_amount):,.2f}."
                            )
                            db.add(audit)

                    elif txn_type == "OUTFLOW":
                        # Outflow Payment for Supplier Bill
                        party, _, _ = resolve_or_create_party(db, party_raw, "VENDOR", "raw_payments_receipts.csv")
                        
                        bill = db.query(Bill).filter(Bill.bill_number == ref_doc).first()
                        bill_id = bill.id if bill else None

                        payment = Payment(
                            payment_type="OUTFLOW",
                            party_id=party.id,
                            bill_id=bill_id,
                            amount=amt,
                            payment_date=pay_date,
                            payment_method=method,
                            reference_no=ref_no,
                            notes=notes
                        )
                        db.add(payment)

                        if bill:
                            bill.paid_amount = (bill.paid_amount or Decimal("0.00")) + amt
                            if bill.paid_amount >= bill.total_amount:
                                bill.status = "PAID"
                            elif bill.paid_amount > 0:
                                bill.status = "PARTIALLY_PAID"
                            elif bill.due_date < today:
                                bill.status = "OVERDUE"
                            else:
                                bill.status = "UNPAID"
                            db.add(bill)

                    stats["payments_processed"] += 1
                except Exception as e:
                    stats["errors"].append(f"Payment Row Error: {str(e)}")

        db.commit()

    stats["parties_normalized"] = db.query(Party).count()
    stats["audit_logs_created"] = db.query(InvoiceAuditLog).count()
    return stats

if __name__ == "__main__":
    from database import SessionLocal
    db = SessionLocal()
    try:
        results = run_full_etl(db)
        print("ETL Pipeline Executed Successfully!")
        print(results)
    finally:
        db.close()
