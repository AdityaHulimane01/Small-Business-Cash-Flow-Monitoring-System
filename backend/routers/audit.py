from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import InvoiceAuditLog, Invoice
from schemas import InvoiceAuditLogOut

router = APIRouter(prefix="/api/audit", tags=["Audit Trail"])

@router.get("", response_model=List[InvoiceAuditLogOut])
def list_audit_logs(
    invoice_id: Optional[int] = None,
    event_type: Optional[str] = None,
    limit: int = Query(100, le=500),
    db: Session = Depends(get_db)
):
    """
    Returns invoice audit logs with invoice_number and timeline details.
    """
    query = db.query(InvoiceAuditLog).join(Invoice)
    if invoice_id:
        query = query.filter(InvoiceAuditLog.invoice_id == invoice_id)
    if event_type:
        query = query.filter(InvoiceAuditLog.event_type == event_type.upper())

    logs = query.order_by(InvoiceAuditLog.timestamp.desc()).limit(limit).all()

    result = []
    for l in logs:
        item = InvoiceAuditLogOut.from_orm(l)
        item.invoice_number = l.invoice.invoice_number if l.invoice else "N/A"
        result.append(item)
    return result

@router.get("/invoice/{invoice_id}", response_model=List[InvoiceAuditLogOut])
def get_invoice_audit_trail(invoice_id: int, db: Session = Depends(get_db)):
    """
    Returns full chronological audit history for a specific invoice.
    """
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    logs = db.query(InvoiceAuditLog).filter(
        InvoiceAuditLog.invoice_id == invoice_id
    ).order_by(InvoiceAuditLog.timestamp.asc()).all()

    result = []
    for l in logs:
        item = InvoiceAuditLogOut.from_orm(l)
        item.invoice_number = inv.invoice_number
        result.append(item)
    return result
