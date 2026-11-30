import sys
from sqlalchemy import text
from database import engine, Base
import models

def init_database():
    print("Connecting to PostgreSQL and creating schema...")
    Base.metadata.create_all(bind=engine)
    print("Base tables created successfully:")
    for table_name in Base.metadata.tables.keys():
        print(f"  - {table_name}")

    # Create helpful analytical views for Data Engineering showcase
    views_sql = """
    -- 1. Accounts Receivable (AR) Aging View
    CREATE OR REPLACE VIEW view_ar_aging AS
    SELECT 
        i.id AS invoice_id,
        i.invoice_number,
        p.id AS party_id,
        p.name AS customer_name,
        i.issue_date,
        i.due_date,
        i.total_amount,
        i.paid_amount,
        (i.total_amount - i.paid_amount) AS balance_due,
        i.status,
        CASE 
            WHEN i.status = 'PAID' THEN 'Paid'
            WHEN CURRENT_DATE <= i.due_date THEN 'Current (Not Due)'
            WHEN CURRENT_DATE - i.due_date BETWEEN 1 AND 30 THEN '1-30 Days Overdue'
            WHEN CURRENT_DATE - i.due_date BETWEEN 31 AND 60 THEN '31-60 Days Overdue'
            WHEN CURRENT_DATE - i.due_date BETWEEN 61 AND 90 THEN '61-90 Days Overdue'
            ELSE '90+ Days Overdue'
        END AS aging_bucket,
        GREATEST(0, (CURRENT_DATE - i.due_date)) AS days_overdue
    FROM invoices i
    JOIN parties p ON i.party_id = p.id
    WHERE i.is_duplicate = FALSE;

    -- 2. Accounts Payable (AP) Aging View
    CREATE OR REPLACE VIEW view_ap_aging AS
    SELECT 
        b.id AS bill_id,
        b.bill_number,
        p.id AS party_id,
        p.name AS vendor_name,
        b.issue_date,
        b.due_date,
        b.total_amount,
        b.paid_amount,
        (b.total_amount - b.paid_amount) AS balance_due,
        b.status,
        b.category,
        CASE 
            WHEN b.status = 'PAID' THEN 'Paid'
            WHEN CURRENT_DATE <= b.due_date THEN 'Current (Not Due)'
            WHEN CURRENT_DATE - b.due_date BETWEEN 1 AND 30 THEN '1-30 Days Overdue'
            WHEN CURRENT_DATE - b.due_date BETWEEN 31 AND 60 THEN '31-60 Days Overdue'
            WHEN CURRENT_DATE - b.due_date BETWEEN 61 AND 90 THEN '61-90 Days Overdue'
            ELSE '90+ Days Overdue'
        END AS aging_bucket,
        GREATEST(0, (CURRENT_DATE - b.due_date)) AS days_overdue
    FROM bills b
    JOIN parties p ON b.party_id = p.id;

    -- 3. Monthly Cash Flow Summary View (Actual Inflows vs Outflows)
    CREATE OR REPLACE VIEW view_monthly_cashflow AS
    WITH months AS (
        SELECT to_char(payment_date, 'YYYY-MM') AS month_key
        FROM payments
        GROUP BY 1
    ),
    inflows AS (
        SELECT 
            to_char(payment_date, 'YYYY-MM') AS month_key,
            COALESCE(SUM(amount), 0) AS total_inflow
        FROM payments
        WHERE payment_type = 'INFLOW'
        GROUP BY 1
    ),
    outflows AS (
        SELECT 
            to_char(payment_date, 'YYYY-MM') AS month_key,
            COALESCE(SUM(amount), 0) AS total_outflow
        FROM payments
        WHERE payment_type = 'OUTFLOW'
        GROUP BY 1
    )
    SELECT 
        m.month_key,
        COALESCE(inf.total_inflow, 0) AS cash_inflow,
        COALESCE(outf.total_outflow, 0) AS cash_outflow,
        (COALESCE(inf.total_inflow, 0) - COALESCE(outf.total_outflow, 0)) AS net_cashflow
    FROM months m
    LEFT JOIN inflows inf ON m.month_key = inf.month_key
    LEFT JOIN outflows outf ON m.month_key = outf.month_key
    ORDER BY m.month_key ASC;
    """

    with engine.begin() as conn:
        conn.execute(text(views_sql))
    print("Analytical Views (view_ar_aging, view_ap_aging, view_monthly_cashflow) created successfully!")

if __name__ == "__main__":
    init_database()
