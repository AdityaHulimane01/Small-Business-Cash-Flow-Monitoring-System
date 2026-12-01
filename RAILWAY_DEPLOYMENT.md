# 🚀 Railway Deployment Guide (Analytics Dashboard + Supabase PostgreSQL)

Your application is configured for **Single-Service Unified Deployment**:
Railway will automatically build the **React Data Visualization Dashboard** and **FastAPI Analytics API**, serving the **deployed dashboard only** (no multi-page CRUD website) on a free `*.up.railway.app` HTTPS domain backed by **Supabase PostgreSQL 17**.

---

## 📋 Step 1: Push Project to GitHub

Open PowerShell or terminal in your project folder (`d:\Small Bussiness Cashflow System`):

```bash
git add .
git commit -m "Deploy analytics dashboard and ETL notebook"
git push origin main
```

---

## ☁️ Step 2: Deploy on Railway

1. Go to [railway.com](https://railway.com) and log in with your GitHub account.
2. Click **+ New Project** $\rightarrow$ **Deploy from GitHub repo**.
3. Select your repository.
4. Railway will automatically detect `Dockerfile` and `railway.json`.
5. In the **Variables** tab, add the **IPv4-compatible Supabase Pooler `DATABASE_URL`** (so Railway never disconnects from Supabase):
   ```text
   postgresql://postgres.wpstsgjdearynkxvnnsd:Aditya%408421981105@aws-0-ap-northeast-2.pooler.supabase.com:6543/postgres
   ```
6. In **Settings** $\rightarrow$ **Networking**, click **Generate Domain** (e.g. `cashflow-dashboard.up.railway.app`).

---

## ✅ Step 3: Verify Live Deployed Dashboard

Once Railway finishes building (~2 minutes):
* **Deployed Analytics Dashboard**: `https://YOUR-APP.up.railway.app/`
* **Database Health Check**: `https://YOUR-APP.up.railway.app/api/health`
* **Faculty Presentation Notebook**: [Cashflow_ETL_and_Analytics.ipynb](Cashflow_ETL_and_Analytics.ipynb) (runs all ETL cleaning, missing-value handling, deduplication, RapidFuzz normalization, and visualizations directly against Supabase PostgreSQL).
