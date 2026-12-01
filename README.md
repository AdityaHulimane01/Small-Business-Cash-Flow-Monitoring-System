# Small Business Cash-Flow & Receivables Analytics System

**Course:** Data Engineering and Visualization  
**Database:** PostgreSQL 17 (Hosted on Supabase — Persistent Pooler)  
**ETL & EDA Notebook:** `Cashflow_ETL_and_Analytics.ipynb` (Pandas, RapidFuzz, SQLAlchemy, Matplotlib/Seaborn)  
**Deployed Dashboard:** React (Vite, Tailwind CSS, Recharts) + FastAPI Analytics API (Railway)

---

## 📌 Project Components

1. **Faculty ETL & EDA Notebook ([Cashflow_ETL_and_Analytics.ipynb](Cashflow_ETL_and_Analytics.ipynb)):**
   * **Extract:** Reads raw invoice, supplier bill, and payment CSV datasets (`data/raw/`).
   * **Transform:** Handles missing values (temporal/categorical imputation & invalid row quarantine), exact & business-key duplicate detection, type standardization, RapidFuzz fuzzy entity resolution (`Token Set` / `Token Sort`), and cash reconciliation.
   * **Load:** Connects persistently to **Supabase PostgreSQL 17**, creates/refreshes analytical views (`view_ar_aging`, `view_ap_aging`, `view_monthly_cashflow`), and executes SQL window functions.
   * **Visualize:** Generates 8 inline financial and ETL quality visualizations directly from live PostgreSQL queries.

2. **Deployed Analytics Dashboard (Railway):**
   * Single-page interactive BI dashboard (no multi-page CRUD website) displaying 10 live Recharts visualizations: Monthly Cash Flow Combo, Cumulative Liquidity Area Chart, AR & AP Aging Bars, Receivables Risk Matrix Scatter Plot, AR vs. AP Risk Radar, Expense Category Donut, Top Counterparties Stacked Bar, Payment Channels Grouped Bar, and ETL Confidence Histogram.

---

## 🚀 Railway Deployment

See [RAILWAY_DEPLOYMENT.md](RAILWAY_DEPLOYMENT.md) for deploying the live dashboard connected to Supabase PostgreSQL.
