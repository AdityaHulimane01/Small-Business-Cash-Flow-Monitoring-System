from datetime import datetime, date
from sqlalchemy import (
    Column, Integer, String, Float, Numeric, Boolean, Date, DateTime, 
    ForeignKey, Text, Enum, Index
)
from sqlalchemy.orm import relationship
try:
    from .database import Base
except ImportError:
    from database import Base

class Party(Base):
    """
    Normalized business entity (Customer or Vendor).
    Deduplicated canonical reference.
    """
    __tablename__ = "parties"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, unique=True, index=True)
    entity_type = Column(String(50), nullable=False, default="CUSTOMER")  # CUSTOMER, VENDOR, BOTH
    contact_email = Column(String(255), nullable=True)
    contact_phone = Column(String(50), nullable=True)
    payment_terms_days = Column(Integer, default=30)
    created_at = Column(DateTime, default=datetime.utcnow)

    aliases = relationship("EntityAlias", back_populates="party", cascade="all, delete-orphan")
    invoices = relationship("Invoice", back_populates="party")
    bills = relationship("Bill", back_populates="party")
    payments = relationship("Payment", back_populates="party")

class EntityAlias(Base):
    """
    Maps raw inconsistent names found in spreadsheets to the canonical Party.
    Tracks normalization score and matching technique.
    """
    __tablename__ = "entity_aliases"

    id = Column(Integer, primary_key=True, index=True)
    party_id = Column(Integer, ForeignKey("parties.id", ondelete="CASCADE"), nullable=False)
    raw_name = Column(String(255), nullable=False, unique=True, index=True)
    confidence_score = Column(Float, default=1.0)  # 0.0 to 1.0 (100% for exact match)
    match_method = Column(String(50), default="EXACT")  # EXACT, FUZZY, MANUAL
    source_file = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    party = relationship("Party", back_populates="aliases")

class Invoice(Base):
    """
    Receivables (Money owed by customers to the small business).
    """
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(100), nullable=False, index=True)
    party_id = Column(Integer, ForeignKey("parties.id"), nullable=False, index=True)
    issue_date = Column(Date, nullable=False, default=date.today)
    due_date = Column(Date, nullable=False)
    total_amount = Column(Numeric(12, 2), nullable=False)
    paid_amount = Column(Numeric(12, 2), default=0.00)
    status = Column(String(50), default="SENT", index=True)  # DRAFT, SENT, PARTIALLY_PAID, PAID, OVERDUE, CANCELLED
    is_duplicate = Column(Boolean, default=False)
    duplicate_of = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    party = relationship("Party", back_populates="invoices")
    payments = relationship("Payment", back_populates="invoice", cascade="all, delete-orphan")
    audit_logs = relationship("InvoiceAuditLog", back_populates="invoice", cascade="all, delete-orphan")

class Bill(Base):
    """
    Payables (Money owed to suppliers / operating expenses).
    """
    __tablename__ = "bills"

    id = Column(Integer, primary_key=True, index=True)
    bill_number = Column(String(100), nullable=False, index=True)
    party_id = Column(Integer, ForeignKey("parties.id"), nullable=False, index=True)
    issue_date = Column(Date, nullable=False, default=date.today)
    due_date = Column(Date, nullable=False)
    total_amount = Column(Numeric(12, 2), nullable=False)
    paid_amount = Column(Numeric(12, 2), default=0.00)
    category = Column(String(100), default="OPERATIONS")  # OPERATIONS, INVENTORY, UTILITIES, RENT, SERVICES
    status = Column(String(50), default="UNPAID", index=True)  # UNPAID, PARTIALLY_PAID, PAID, OVERDUE, CANCELLED
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    party = relationship("Party", back_populates="bills")
    payments = relationship("Payment", back_populates="bill", cascade="all, delete-orphan")

class Payment(Base):
    """
    Cash movements:
    - INFLOW: Customer payment for an Invoice
    - OUTFLOW: Business payment for a Bill / Expense
    """
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    payment_type = Column(String(20), nullable=False)  # INFLOW, OUTFLOW
    party_id = Column(Integer, ForeignKey("parties.id"), nullable=False, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="SET NULL"), nullable=True)
    bill_id = Column(Integer, ForeignKey("bills.id", ondelete="SET NULL"), nullable=True)
    amount = Column(Numeric(12, 2), nullable=False)
    payment_date = Column(Date, nullable=False)
    payment_method = Column(String(50), default="BANK_TRANSFER")  # BANK_TRANSFER, CHECK, STRIPE, CASH, CARD
    reference_no = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    party = relationship("Party", back_populates="payments")
    invoice = relationship("Invoice", back_populates="payments")
    bill = relationship("Bill", back_populates="payments")

class InvoiceAuditLog(Base):
    """
    Invoice-level audit trail: Tracks every creation, modification, status transition,
    and payment logged for audit compliance.
    """
    __tablename__ = "invoice_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id", ondelete="CASCADE"), nullable=False, index=True)
    event_type = Column(String(50), nullable=False)  # CREATED, UPDATED, STATUS_CHANGED, PAYMENT_APPLIED, DUPLICATE_FLAGGED
    action_by = Column(String(100), default="system")
    old_status = Column(String(50), nullable=True)
    new_status = Column(String(50), nullable=True)
    amount_change = Column(Numeric(12, 2), nullable=True)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)

    invoice = relationship("Invoice", back_populates="audit_logs")
