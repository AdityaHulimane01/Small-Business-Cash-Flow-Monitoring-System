# 🚀 Railway Deployment Guide (1-Click Unified Service)

Your application is configured for **Single-Service Unified Deployment**:
Railway will automatically build both the **React Frontend** and the **FastAPI Backend**, serving the full web dashboard and REST API on a single free `*.up.railway.app` HTTPS domain!

---

## 📋 Step 1: Push Project to GitHub

Open PowerShell or terminal in your project folder (`d:\Small Bussiness Cashflow System`):

```bash
git init
git add .
git commit -m "Cashflow system railway ready"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git push -u origin main
```

---

## ☁️ Step 2: Deploy on Railway

1. Go to [railway.com](https://railway.com) and log in with your GitHub account.
2. Click **+ New Project** $\rightarrow$ **Deploy from GitHub repo**.
3. Select your repository.
4. Railway will automatically detect the `Dockerfile` and `railway.json`.
5. Click **Variables** tab and add this single environment variable:
   * **`DATABASE_URL`**:
     ```text
     postgresql://postgres:Aditya%408421981105@db.wpstsgjdearynkxvnnsd.supabase.co:5432/postgres
     ```
6. In **Settings** $\rightarrow$ **Networking**, click **Generate Domain** (e.g. `cashflow-system-production.up.railway.app`).

---

## ✅ Step 3: Verify Live App

Once Railway finishes building (takes ~2 minutes):
* **Web Dashboard**: `https://YOUR-APP.up.railway.app/`
* **API Documentation**: `https://YOUR-APP.up.railway.app/docs`
* **Health Check**: `https://YOUR-APP.up.railway.app/api/health`

Both the React UI and the FastAPI backend are live, fully connected to your Supabase PostgreSQL database!
