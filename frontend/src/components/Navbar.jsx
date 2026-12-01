import React, { useState, useEffect } from 'react';
import { Database, BarChart3, RefreshCw } from 'lucide-react';
import { api } from '../services/api';

export default function Navbar({ onRefresh }) {
  const [dbStatus, setDbStatus] = useState({ online: false, checking: true, version: '' });
  const [refreshing, setRefreshing] = useState(false);

  const checkHealth = () => {
    api.getHealth()
      .then((res) => {
        setDbStatus({
          online: res.status === 'HEALTHY',
          checking: false,
          version: res.database || 'PostgreSQL',
        });
      })
      .catch(() => {
        setDbStatus({ online: false, checking: false, version: 'Offline' });
      });
  };

  useEffect(() => {
    checkHealth();
    const timer = setInterval(checkHealth, 60000);
    return () => clearInterval(timer);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    checkHealth();
    if (onRefresh) onRefresh();
    setTimeout(() => setRefreshing(false), 600);
  };

  return (
    <header className="bg-slate-900/90 backdrop-blur border-b border-slate-800 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Subject Tag */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Database className="w-5 h-5 text-slate-950 font-bold" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-lg text-white tracking-tight">
                  CashFlow<span className="text-emerald-400">Pro</span>
                </span>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                  Analytics Dashboard
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Data Engineering & Visualization • Live PostgreSQL BI
              </p>
            </div>
          </div>

          {/* Right Controls: Refresh + Live Supabase Status */}
          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-slate-800/60 border border-slate-700/70 text-[11px] text-slate-300">
              <BarChart3 className="w-3.5 h-3.5 text-teal-400" />
              <span>10 Visual Analytics</span>
            </div>

            <button
              onClick={handleRefresh}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition"
              title="Refresh live data from Supabase PostgreSQL"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync DB</span>
            </button>

            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-xs">
              {dbStatus.checking ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-slate-300 font-mono text-[11px]">Connecting...</span>
                </>
              ) : dbStatus.online ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-slate-300 font-mono text-[11px]">Supabase Connected</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  <span className="text-rose-300 text-[11px]">DB Disconnected</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
