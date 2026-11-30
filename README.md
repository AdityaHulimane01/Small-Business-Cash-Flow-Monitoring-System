# Small Business Cash-Flow & Receivables Monitoring System

**Course:** Data Engineering and Visualization  
**Database:** PostgreSQL 17 (Hosted on Supabase)  
**Backend:** Python (FastAPI, SQLAlchemy, RapidFuzz, Pandas)  
**Frontend:** React (Vite, Tailwind CSS, Recharts, Lucide Icons)  

---

## 📌 Problem Statement & Solution

A small business frequently records invoices, receipts, expenses, supplier bills, and payment dates in disparate spreadsheets. Inconsistent customer/vendor names (e.g. *"Acme Corp"*, *"ACME Corporation"*, *"Acme Inc."*) and duplicate invoices obscure the business's true cash position.

### Required Coursework Functionality Implemented:
1. **Normalize Customer/Vendor References:** Automated Entity Resolution pipeline using Token Set / Token Sort string similarity to resolve messy names to master canonical parties.
2. **Identify Overdue Receivables & Payables:** SQL-computed aging buckets (`Current`, `1-30 Days`, `31-60 Days`, `61-90 Days`, `90+ Days Overdue`) with visual breakdown charts.
3. **Summarize Monthly Inflows/Outflows:** Reconciled cash movements aggregated into monthly cashflow waterfall and net cash position forecasts.
4. **Invoice-Level Audit Trail:** Immutable event log tracking creation, payments applied, status shifts, and duplicate flags.
5. **Full CRUD Manipulations:** Interactive UI to Create, Read, Update, and Delete invoices and bills, plus record payments.

---

## 🏗️ Architecture & Database Modeling

```
Spreadsheets (.csv) ──> [Data Cleaning & Normalizer] ──> [Supabase PostgreSQL 17]
                                                            ├── parties (Canonical Entities)
                                                            ├── entity_aliases (Fuzzy Mappings)
                                                            ├── invoices (Receivables)
                                                            ├── bills (Payables)
                                                            ├── payments (Inflows / Outflows)
                                                            └── invoice_audit_logs (Audit Trail)
                                                                    │
[React Dashboard (Port 5173)] <── [FastAPI API (Port 8000)] <───────┘
```

### PostgreSQL Analytical Views
- `view_ar_aging`: Dynamically categorizes customer invoices into aging intervals and balance due.
- `view_ap_aging`: Categorizes supplier bills into aging intervals.
- `view_monthly_cashflow`: Calculates monthly cash inflows, outflows, and net cashflow.

---

## 🚀 How to Run the Project

### 1. Start Both Services (Single Command)
Run the root launcher:
```bash
python start_system.py
```

Or run Backend and Frontend separately:
- **Backend:** Double-click `run_backend.bat` or run:
  ```bash
  cd backend
  python -m uvicorn main:app --reload --port 8000
  ```
- **Frontend:** Double-click `run_frontend.bat` or run:
  ```bash
  cd frontend
  npm run dev
  ```

### 2. Access the Application
- **Web Dashboard:** [http://localhost:5173](http://localhost:5173)
- **FastAPI Interactive Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Database Health Check:** [http://localhost:8000/api/health](http://localhost:8000/api/health)

---

## 🔬 Key Modules

| Path | Purpose |
| :--- | :--- |
| `backend/database.py` | Connection pooling and engine setup with Supabase SSL. |
| `backend/models.py` | SQLAlchemy ORM models (3NF schema with audit logs and aliases). |
| `backend/init_db.py` | Schema migration and analytical SQL views creation. |
| `backend/services/normalizer.py` | String tokenization and fuzzy matching logic (`rapidfuzz`). |
| `backend/services/etl.py` | Automated spreadsheet ingestion, duplicate detection, and cash reconciliation. |
| `backend/routers/` | RESTful endpoints for Analytics, Invoices, Bills, Parties, Pipeline, and Audit. |
| `frontend/src/components/` | React dashboard, aging charts, CRUD tables, normalization center, and audit timeline. |
