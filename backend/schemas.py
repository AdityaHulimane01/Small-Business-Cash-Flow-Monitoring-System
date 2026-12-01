from datetime import date, datetime
from typing import Optional, List, Any
from decimal import Decimal
from pydantic import BaseModel, Field

# ----------------- Entity / Party Schemas -----------------
class EntityAliasOut(BaseModel):
    id: int
    raw_name: str
    confidence_score: float
    match_method: str
    source_file: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class PartyBase(BaseModel):
    name: str
    entity_type: str = "CUSTOMER"  # CUSTOMER, VENDOR, BOTH
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    payment_terms_days: int = 30

class PartyCreate(PartyBase):
    pass

class PartyOut(PartyBase):
    id: int
    created_at: datetime
    aliases: List[EntityAliasOut] = []

    class Config:
        from_attributes = True

# ----------------- Invoice Schemas -----------------
class InvoiceBase(BaseModel):
    invoice_number: str
    party_id: int
    issue_date: date
    due_date: date
    total_amount: Decimal
    status: Optional[str] = "SENT"
    notes: Optional[str] = None

class InvoiceCreate(InvoiceBase):
    pass

class InvoiceUpdate(BaseModel):
    party_id: Optional[int] = None
    due_date: Optional[date] = None
    total_amount: Optional[Decimal] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class InvoicePaymentRecord(BaseModel):
    amount: Decimal
    payment_date: Optional[date] = None
    payment_method: str = "BANK_TRANSFER"
    reference_no: Optional[str] = None
    notes: Optional[str] = None

class InvoiceOut(InvoiceBase):
    id: int
    paid_amount: Decimal
    is_duplicate: bool
    duplicate_of: Optional[str] = None
    customer_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ----------------- Bill Schemas -----------------
class BillBase(BaseModel):
    bill_number: str
    party_id: int
    issue_date: date
    due_date: date
    total_amount: Decimal
    category: Optional[str] = "OPERATIONS"
    status: Optional[str] = "UNPAID"
    notes: Optional[str] = None

class BillCreate(BillBase):
    pass

class BillUpdate(BaseModel):
    party_id: Optional[int] = None
    due_date: Optional[date] = None
    total_amount: Optional[Decimal] = None
    category: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None

class BillOut(BillBase):
    id: int
    paid_amount: Decimal
    vendor_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ----------------- Payment Schemas -----------------
class PaymentOut(BaseModel):
    id: int
    payment_type: str
    party_id: int
    party_name: Optional[str] = None
    invoice_id: Optional[int] = None
    bill_id: Optional[int] = None
    amount: Decimal
    payment_date: date
    payment_method: str
    reference_no: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# ----------------- Audit Trail Schemas -----------------
class InvoiceAuditLogOut(BaseModel):
    id: int
    invoice_id: int
    invoice_number: Optional[str] = None
    event_type: str
    action_by: str
    old_status: Optional[str] = None
    new_status: Optional[str] = None
    amount_change: Optional[Decimal] = None
    details: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True

# ----------------- Analytics & KPI Schemas -----------------
class DashboardSummaryOut(BaseModel):
    total_receivables: Decimal
    total_overdue_receivables: Decimal
    total_payables: Decimal
    total_overdue_payables: Decimal
    net_position: Decimal
    active_invoices_count: int
    overdue_invoices_count: int
    active_bills_count: int
    overdue_bills_count: int
    total_normalized_parties: int
    flagged_duplicates_count: int

class AgingBucketItem(BaseModel):
    bucket: str
    amount: Decimal
    count: int

class MonthlyCashflowItem(BaseModel):
    month: str
    inflow: Decimal
    outflow: Decimal
    net: Decimal

class CumulativeCashflowItem(BaseModel):
    month: str
    inflow: Decimal
    outflow: Decimal
    net: Decimal
    cumulative_inflow: Decimal
    cumulative_outflow: Decimal
    cumulative_net: Decimal

class ExpenseCategoryItem(BaseModel):
    category: str
    total_amount: Decimal
    paid_amount: Decimal
    unpaid_amount: Decimal
    bill_count: int

class PaymentMethodItem(BaseModel):
    method: str
    inflow_amount: Decimal
    outflow_amount: Decimal
    total_amount: Decimal
    tx_count: int

class PartyExposureItem(BaseModel):
    party_id: int
    party_name: str
    total_amount: Decimal
    paid_amount: Decimal
    balance_due: Decimal
    doc_count: int
    overdue_count: int

class TopPartiesOut(BaseModel):
    customers: List[PartyExposureItem]
    vendors: List[PartyExposureItem]

class RiskMatrixItem(BaseModel):
    invoice_id: int
    invoice_number: str
    customer_name: str
    days_overdue: int
    balance_due: Decimal
    total_amount: Decimal
    aging_bucket: str

class ResolutionMethodItem(BaseModel):
    method: str
    count: int
    avg_confidence: float

class ConfidenceBucketItem(BaseModel):
    range_label: str
    count: int

class PipelineQualityOut(BaseModel):
    total_parties: int
    total_aliases: int
    duplicates_caught: int
    resolution_breakdown: List[ResolutionMethodItem]
    confidence_histogram: List[ConfidenceBucketItem]

class AuditEventCountItem(BaseModel):
    event_type: str
    count: int

class AuditTrailRecordOut(BaseModel):
    id: int
    invoice_id: int
    invoice_number: str
    customer_name: str
    is_duplicate: bool
    event_type: str
    action_by: str
    old_status: Optional[str] = None
    new_status: Optional[str] = None
    amount_change: Optional[Decimal] = None
    details: Optional[str] = None
    timestamp: datetime

class AuditTrailAnalyticsOut(BaseModel):
    total_events: int
    event_summary: List[AuditEventCountItem]
    logs: List[AuditTrailRecordOut]

class OverdueReceivableItem(BaseModel):
    invoice_id: int
    invoice_number: str
    customer_name: str
    issue_date: date
    due_date: date
    total_amount: Decimal
    paid_amount: Decimal
    balance_due: Decimal
    days_overdue: int
    aging_bucket: str

class OverduePayableItem(BaseModel):
    bill_id: int
    bill_number: str
    vendor_name: str
    category: str
    issue_date: date
    due_date: date
    total_amount: Decimal
    paid_amount: Decimal
    balance_due: Decimal
    days_overdue: int
    aging_bucket: str

class OverdueItemsOut(BaseModel):
    overdue_receivables: List[OverdueReceivableItem]
    overdue_payables: List[OverduePayableItem]

class EntityMappingOut(BaseModel):
    id: int
    raw_name: str
    canonical_name: str
    entity_type: str
    match_method: str
    confidence_score: float
    source_file: Optional[str] = None
