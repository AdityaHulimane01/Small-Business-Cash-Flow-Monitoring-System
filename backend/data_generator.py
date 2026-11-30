import os
import random
import csv
from datetime import datetime, timedelta

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "raw")
os.makedirs(DATA_DIR, exist_ok=True)

# 1. Canonical Entities and their typical messy aliases
CUSTOMERS = {
    "Acme Corporation": [
        "Acme Corp", "ACME Corporation", "Acme Inc.", "Acme Corp.", "acme corp"
    ],
    "Global Logistics LLC": [
        "Global Logistics LLC", "Global Logistics", "GL Logistics", "Global Logistic LLC"
    ],
    "Apex Tech Solutions": [
        "Apex Tech Solutions", "Apex Tech", "Apex Technology", "Apex Tech Sol."
    ],
    "Starlight Retailers": [
        "Starlight Retailers", "Starlight Retail", "Star Light Retailers", "Starlight Ret."
    ],
    "Horizon Dynamics": [
        "Horizon Dynamics", "Horizon Dynamic", "Horizon Dyn.", "HORIZON DYNAMICS"
    ],
    "Nexus Healthcare": [
        "Nexus Healthcare", "Nexus Health Care", "Nexus Health", "Nexus Healthcare Inc"
    ],
    "Vanguard Industrial Supplies": [
        "Vanguard Industrial Supplies", "Vanguard Industrial", "Vanguard Ind. Supplies"
    ]
}

VENDORS = {
    "TechCloud Hosting": [
        "TechCloud Hosting", "TechCloud Services", "Tech Cloud", "TechCloud Inc"
    ],
    "OfficeDepot Express": [
        "OfficeDepot Express", "Office Depot Inc", "Office Depot", "OfficeDepot"
    ],
    "Metro Electric & Power": [
        "Metro Electric & Power", "Metro Power", "Metro Electric Co.", "Metro Power Co"
    ],
    "Prime Packaging Materials": [
        "Prime Packaging Materials", "Prime Packaging", "Prime Pack LLC"
    ],
    "Velocity Freight Services": [
        "Velocity Freight Services", "Velocity Freight", "Velocity Cargo"
    ],
    "Downtown Commercial Realty": [
        "Downtown Commercial Realty", "Downtown Realty LLC", "Downtown Commercial Properties"
    ]
}

def generate_messy_data():
    random.seed(42)
    today = datetime.now().date()
    
    # -------------------------------------------------------------
    # 1. Generate Invoices (Receivables) with Typos & Duplicates
    # -------------------------------------------------------------
    invoices_file = os.path.join(DATA_DIR, "raw_invoices.csv")
    invoices_data = []
    
    invoice_num_seq = 1001
    
    for _ in range(50):
        canonical_cust = random.choice(list(CUSTOMERS.keys()))
        # Pick a random messy alias
        messy_name = random.choice(CUSTOMERS[canonical_cust])
        
        # Issue date in the last 6 months
        days_ago = random.randint(10, 180)
        issue_date = today - timedelta(days=days_ago)
        terms = random.choice([15, 30, 45])
        due_date = issue_date + timedelta(days=terms)
        
        amount = round(random.uniform(850.0, 14500.0), 2)
        inv_code = f"INV-2024-{invoice_num_seq}"
        invoice_num_seq += 1
        
        invoices_data.append({
            "invoice_number": inv_code,
            "customer_name": messy_name,
            "issue_date": issue_date.isoformat(),
            "due_date": due_date.isoformat(),
            "amount": amount,
            "terms_days": terms,
            "notes": f"Standard consulting & service order for {messy_name}"
        })

    # INTENTIONALLY INJECT 4 DUPLICATES to test deduplication / audit logic:
    # Duplicate A: Exact duplicate invoice number & customer
    dup1 = dict(invoices_data[5])
    invoices_data.append(dup1)
    
    # Duplicate B: Duplicate invoice number with slight amount typo (re-billed)
    dup2 = dict(invoices_data[12])
    dup2["amount"] = round(dup2["amount"] + 50.0, 2)
    dup2["notes"] = "Re-sent invoice with revised handling fee"
    invoices_data.append(dup2)

    # Duplicate C: Duplicate invoice number with different alias of the same customer
    dup3 = dict(invoices_data[20])
    canonical = None
    for k, aliases in CUSTOMERS.items():
        if dup3["customer_name"] in aliases:
            canonical = k
            break
    if canonical:
        alt_alias = [a for a in CUSTOMERS[canonical] if a != dup3["customer_name"]]
        if alt_alias:
            dup3["customer_name"] = alt_alias[0]
    invoices_data.append(dup3)

    with open(invoices_file, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["invoice_number", "customer_name", "issue_date", "due_date", "amount", "terms_days", "notes"])
        writer.writeheader()
        writer.writerows(invoices_data)

    print(f"Generated {len(invoices_data)} raw invoices at {invoices_file}")

    # -------------------------------------------------------------
    # 2. Generate Supplier Bills (Payables) with Inconsistent Names
    # -------------------------------------------------------------
    bills_file = os.path.join(DATA_DIR, "raw_supplier_bills.csv")
    bills_data = []
    bill_seq = 501
    
    categories = ["OPERATIONS", "INVENTORY", "UTILITIES", "RENT", "SERVICES", "SUPPLIES"]
    
    for _ in range(40):
        canonical_vendor = random.choice(list(VENDORS.keys()))
        messy_vendor = random.choice(VENDORS[canonical_vendor])
        
        days_ago = random.randint(5, 160)
        issue_date = today - timedelta(days=days_ago)
        terms = random.choice([15, 30, 60])
        due_date = issue_date + timedelta(days=terms)
        
        amount = round(random.uniform(300.0, 9500.0), 2)
        category = random.choice(categories)
        bill_code = f"BILL-2024-{bill_seq}"
        bill_seq += 1
        
        bills_data.append({
            "bill_number": bill_code,
            "vendor_name": messy_vendor,
            "issue_date": issue_date.isoformat(),
            "due_date": due_date.isoformat(),
            "amount": amount,
            "category": category,
            "notes": f"Monthly billing from {messy_vendor}"
        })

    with open(bills_file, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["bill_number", "vendor_name", "issue_date", "due_date", "amount", "category", "notes"])
        writer.writeheader()
        writer.writerows(bills_data)

    print(f"Generated {len(bills_data)} raw bills at {bills_file}")

    # -------------------------------------------------------------
    # 3. Generate Cash Receipts & Outflow Payments
    # -------------------------------------------------------------
    payments_file = os.path.join(DATA_DIR, "raw_payments_receipts.csv")
    payments_data = []
    
    methods = ["BANK_TRANSFER", "STRIPE", "CHECK", "CREDIT_CARD", "ACH"]
    
    # Generate customer receipts (Inflows for some invoices)
    # We pay off ~60% of invoices in full or part, leaving others overdue
    for inv in invoices_data[:35]:
        inv_date = datetime.strptime(inv["issue_date"], "%Y-%m-%d").date()
        # Payment occurred between issue_date and today
        max_delay = min(75, (today - inv_date).days)
        if max_delay > 0:
            payment_date = inv_date + timedelta(days=random.randint(1, max_delay))
            # 80% paid in full, 20% partial
            is_full = random.random() > 0.2
            pay_amount = inv["amount"] if is_full else round(inv["amount"] * random.uniform(0.3, 0.7), 2)
            
            payments_data.append({
                "transaction_type": "INFLOW",
                "reference_doc": inv["invoice_number"],
                "party_name": inv["customer_name"],
                "amount": pay_amount,
                "payment_date": payment_date.isoformat(),
                "payment_method": random.choice(methods),
                "reference_no": f"TXN-IN-{random.randint(100000, 999999)}",
                "notes": "Full customer settlement" if is_full else "Partial installment payment"
            })

    # Generate supplier bill payments (Outflows for some bills)
    for bill in bills_data[:28]:
        bill_date = datetime.strptime(bill["issue_date"], "%Y-%m-%d").date()
        max_delay = min(60, (today - bill_date).days)
        if max_delay > 0:
            payment_date = bill_date + timedelta(days=random.randint(1, max_delay))
            is_full = random.random() > 0.15
            pay_amount = bill["amount"] if is_full else round(bill["amount"] * 0.5, 2)
            
            payments_data.append({
                "transaction_type": "OUTFLOW",
                "reference_doc": bill["bill_number"],
                "party_name": bill["vendor_name"],
                "amount": pay_amount,
                "payment_date": payment_date.isoformat(),
                "payment_method": random.choice(methods),
                "reference_no": f"TXN-OUT-{random.randint(100000, 999999)}",
                "notes": "Vendor bill settlement" if is_full else "Deposit payment"
            })

    with open(payments_file, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["transaction_type", "reference_doc", "party_name", "amount", "payment_date", "payment_method", "reference_no", "notes"])
        writer.writeheader()
        writer.writerows(payments_data)

    print(f"Generated {len(payments_data)} cash transactions at {payments_file}")

if __name__ == "__main__":
    generate_messy_data()
