from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from decimal import Decimal
from datetime import date
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Bill, Party, Payment
from schemas import BillOut, BillCreate, BillUpdate

router = APIRouter(prefix="/api/bills", tags=["Supplier Bills (Payables)"])

@router.get("", response_model=List[BillOut])
def list_bills(
    status: Optional[str] = None,
    category: Optional[str] = None,
    party_id: Optional[int] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Bill).join(Party)
    if status:
        query = query.filter(Bill.status == status.upper())
    if category:
        query = query.filter(Bill.category == category.upper())
    if party_id:
        query = query.filter(Bill.party_id == party_id)
    if search:
        search_filter = or_(
            Bill.bill_number.ilike(f"%{search}%"),
            Party.name.ilike(f"%{search}%"),
            Bill.category.ilike(f"%{search}%"),
            Bill.notes.ilike(f"%{search}%")
        )
        query = query.filter(search_filter)

    bills = query.order_by(Bill.issue_date.desc()).all()
    result = []
    for b in bills:
        item = BillOut.from_orm(b)
        item.vendor_name = b.party.name if b.party else "Unknown"
        result.append(item)
    return result

@router.get("/{bill_id}", response_model=BillOut)
def get_bill(bill_id: int, db: Session = Depends(get_db)):
    b = db.query(Bill).filter(Bill.id == bill_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Bill not found")
    item = BillOut.from_orm(b)
    item.vendor_name = b.party.name if b.party else "Unknown"
    return item

@router.post("", response_model=BillOut)
def create_bill(payload: BillCreate, db: Session = Depends(get_db)):
    party = db.query(Party).filter(Party.id == payload.party_id).first()
    if not party:
        raise HTTPException(status_code=400, detail="Invalid party_id")

    bill = Bill(
        bill_number=payload.bill_number,
        party_id=payload.party_id,
        issue_date=payload.issue_date,
        due_date=payload.due_date,
        total_amount=payload.total_amount,
        paid_amount=Decimal("0.00"),
        category=payload.category or "OPERATIONS",
        status="OVERDUE" if payload.due_date < date.today() else (payload.status or "UNPAID"),
        notes=payload.notes
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)

    item = BillOut.from_orm(bill)
    item.vendor_name = party.name
    return item

@router.put("/{bill_id}", response_model=BillOut)
def update_bill(bill_id: int, payload: BillUpdate, db: Session = Depends(get_db)):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")

    if payload.party_id is not None:
        party = db.query(Party).filter(Party.id == payload.party_id).first()
        if not party:
            raise HTTPException(status_code=400, detail="Invalid party_id")
        bill.party_id = payload.party_id

    if payload.due_date is not None:
        bill.due_date = payload.due_date
    if payload.total_amount is not None:
        bill.total_amount = payload.total_amount
    if payload.category is not None:
        bill.category = payload.category
    if payload.status is not None:
        bill.status = payload.status
    if payload.notes is not None:
        bill.notes = payload.notes

    db.commit()
    db.refresh(bill)

    item = BillOut.from_orm(bill)
    item.vendor_name = bill.party.name if bill.party else "Unknown"
    return item

@router.delete("/{bill_id}")
def delete_bill(bill_id: int, db: Session = Depends(get_db)):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    db.delete(bill)
    db.commit()
    return {"message": f"Bill #{bill.bill_number} successfully deleted"}

@router.post("/{bill_id}/pay", response_model=BillOut)
def record_bill_payment(
    bill_id: int, 
    amount: Decimal, 
    payment_method: str = "BANK_TRANSFER",
    reference_no: Optional[str] = None,
    notes: Optional[str] = None,
    db: Session = Depends(get_db)
):
    bill = db.query(Bill).filter(Bill.id == bill_id).first()
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")

    payment = Payment(
        payment_type="OUTFLOW",
        party_id=bill.party_id,
        bill_id=bill.id,
        amount=amount,
        payment_date=date.today(),
        payment_method=payment_method,
        reference_no=reference_no,
        notes=notes
    )
    db.add(payment)

    bill.paid_amount = (bill.paid_amount or Decimal("0.00")) + amount
    if bill.paid_amount >= bill.total_amount:
        bill.status = "PAID"
    elif bill.paid_amount > 0:
        bill.status = "PARTIALLY_PAID"

    db.commit()
    db.refresh(bill)

    item = BillOut.from_orm(bill)
    item.vendor_name = bill.party.name
    return item
