import subprocess
import sys
import time
import os

def main():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.join(root_dir, "backend")
    frontend_dir = os.path.join(root_dir, "frontend")

    print("===================================================================")
    print(" 🚀 Starting Small Business Cash-Flow & Receivables Monitoring App")
    print("    Course: Data Engineering & Visualization")
    print("===================================================================")
    print("\n[1/2] Launching FastAPI Backend on http://localhost:8000...")
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "main:app", "--reload", "--port", "8000"],
        cwd=backend_dir
    )

    time.sleep(2)

    print("\n[2/2] Launching Vite React Frontend on http://localhost:5173...")
    frontend_proc = subprocess.Popen(
        ["npm.cmd" if os.name == "nt" else "npm", "run", "dev"],
        cwd=frontend_dir
    )

    print("\n" + "="*65)
    print(" 🎉 System is running live!")
    print(" 🌐 Frontend Web Dashboard: http://localhost:5173")
    print(" 📚 FastAPI Swagger Docs:   http://localhost:8000/docs")
    print(" 🗄️  PostgreSQL Database:    Connected to Supabase")
    print("="*65)
    print("\nPress Ctrl+C to terminate both servers.")

    try:
        backend_proc.wait()
        frontend_proc.wait()
    except KeyboardInterrupt:
        print("\nStopping services...")
        backend_proc.terminate()
        frontend_proc.terminate()
        print("Shutdown complete.")

if __name__ == "__main__":
    main()
