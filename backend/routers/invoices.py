from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from decimal import Decimal
from datetime import date
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Invoice, Party, Payment, InvoiceAuditLog
from schemas import InvoiceOut, InvoiceCreate, InvoiceUpdate, InvoicePaymentRecord

router = APIRouter(prefix="/api/invoices", tags=["Invoices (Receivables)"])

@router.get("", response_model=List[InvoiceOut])
def list_invoices(
    status: Optional[str] = None,
    party_id: Optional[int] = None,
    include_duplicates: bool = True,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Invoice).join(Party)
    if status:
        query = query.filter(Invoice.status == status.upper())
    if party_id:
        query = query.filter(Invoice.party_id == party_id)
    if not include_duplicates:
        query = query.filter(Invoice.is_duplicate == False)
    if search:
        search_filter = or_(
            Invoice.invoice_number.ilike(f"%{search}%"),
            Party.name.ilike(f"%{search}%"),
            Invoice.notes.ilike(f"%{search}%")
        )
        query = query.filter(search_filter)

    invoices = query.order_by(Invoice.issue_date.desc()).all()
    
    # Enrich with customer_name
    result = []
    for inv in invoices:
        item = InvoiceOut.from_orm(inv)
        item.customer_name = inv.party.name if inv.party else "Unknown"
        result.append(item)
    return result

@router.get("/{invoice_id}", response_model=InvoiceOut)
def get_invoice(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    item = InvoiceOut.from_orm(inv)
    item.customer_name = inv.party.name if inv.party else "Unknown"
    return item

@router.post("", response_model=InvoiceOut)
def create_invoice(payload: InvoiceCreate, db: Session = Depends(get_db)):
    # Check party exists
    party = db.query(Party).filter(Party.id == payload.party_id).first()
    if not party:
        raise HTTPException(status_code=400, detail="Invalid party_id")

    # Duplicate check
    is_dup = False
    dup_of = None
    existing = db.query(Invoice).filter(Invoice.invoice_number == payload.invoice_number).first()
    if existing:
        is_dup = True
        dup_of = payload.invoice_number

    inv = Invoice(
        invoice_number=payload.invoice_number,
        party_id=payload.party_id,
        issue_date=payload.issue_date,
        due_date=payload.due_date,
        total_amount=payload.total_amount,
        paid_amount=Decimal("0.00"),
        status="OVERDUE" if payload.due_date < date.today() else (payload.status or "SENT"),
        is_duplicate=is_dup,
        duplicate_of=dup_of,
        notes=payload.notes
    )
    db.add(inv)
    db.flush()

    # Log Audit Record
    audit = InvoiceAuditLog(
        invoice_id=inv.id,
        event_type="CREATED",
        action_by="USER_API",
        new_status=inv.status,
        amount_change=inv.total_amount,
        details=f"Invoice #{inv.invoice_number} created for customer '{party.name}' with amount ${inv.total_amount:,.2f}."
    )
    db.add(audit)

    if is_dup:
        audit_dup = InvoiceAuditLog(
            invoice_id=inv.id,
            event_type="DUPLICATE_FLAGGED",
            action_by="SYSTEM_DETECTION",
            details=f"DUPLICATE WARNING: An invoice with number '{payload.invoice_number}' already exists in database."
        )
        db.add(audit_dup)

    db.commit()
    db.refresh(inv)

    item = InvoiceOut.from_orm(inv)
    item.customer_name = party.name
    return item

@router.put("/{invoice_id}", response_model=InvoiceOut)
def update_invoice(invoice_id: int, payload: InvoiceUpdate, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    old_status = inv.status
    old_amount = inv.total_amount

    if payload.party_id is not None:
        party = db.query(Party).filter(Party.id == payload.party_id).first()
        if not party:
            raise HTTPException(status_code=400, detail="Invalid party_id")
        inv.party_id = payload.party_id

    if payload.due_date is not None:
        inv.due_date = payload.due_date
    if payload.total_amount is not None:
        inv.total_amount = payload.total_amount
    if payload.status is not None:
        inv.status = payload.status
    if payload.notes is not None:
        inv.notes = payload.notes

    # Audit Trail
    audit = InvoiceAuditLog(
        invoice_id=inv.id,
        event_type="UPDATED",
        action_by="USER_API",
        old_status=old_status,
        new_status=inv.status,
        amount_change=(inv.total_amount - old_amount),
        details=f"Invoice #{inv.invoice_number} modified. Amount changed from ${old_amount} to ${inv.total_amount}."
    )
    db.add(audit)
    db.commit()
    db.refresh(inv)

    item = InvoiceOut.from_orm(inv)
    item.customer_name = inv.party.name if inv.party else "Unknown"
    return item

@router.delete("/{invoice_id}")
def delete_invoice(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    # Remove associated audit logs and payments cascade
    db.delete(inv)
    db.commit()
    return {"message": f"Invoice #{inv.invoice_number} successfully deleted"}

@router.post("/{invoice_id}/pay", response_model=InvoiceOut)
def record_invoice_payment(
    invoice_id: int, 
    payload: InvoicePaymentRecord, 
    db: Session = Depends(get_db)
):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    pay_date = payload.payment_date or date.today()
    amt = payload.amount
    if amt <= 0:
        raise HTTPException(status_code=400, detail="Payment amount must be greater than zero")

    # Record Payment
    payment = Payment(
        payment_type="INFLOW",
        party_id=inv.party_id,
        invoice_id=inv.id,
        amount=amt,
        payment_date=pay_date,
        payment_method=payload.payment_method,
        reference_no=payload.reference_no,
        notes=payload.notes
    )
    db.add(payment)

    # Recalculate invoice balance
    old_status = inv.status
    inv.paid_amount = (inv.paid_amount or Decimal("0.00")) + amt

    if inv.paid_amount >= inv.total_amount:
        inv.status = "PAID"
    elif inv.paid_amount > 0:
        inv.status = "PARTIALLY_PAID"

    # Audit Trail Entry
    audit = InvoiceAuditLog(
        invoice_id=inv.id,
        event_type="PAYMENT_APPLIED",
        action_by="USER_API",
        old_status=old_status,
        new_status=inv.status,
        amount_change=amt,
        details=f"Payment of ${amt:,.2f} recorded via {payload.payment_method}. Remaining balance: ${(inv.total_amount - inv.paid_amount):,.2f}."
    )
    db.add(audit)

    db.commit()
    db.refresh(inv)

    item = InvoiceOut.from_orm(inv)
    item.customer_name = inv.party.name
    return item
