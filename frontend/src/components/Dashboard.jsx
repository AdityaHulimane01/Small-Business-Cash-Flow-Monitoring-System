import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Clock, 
  Users, 
  CheckCircle,
  Copy,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  ComposedChart, 
  BarChart,
  Bar, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  CartesianGrid, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { api } from '../services/api';

export default function Dashboard({ onNavigate }) {
  const [summary, setSummary] = useState(null);
  const [arAging, setArAging] = useState([]);
  const [apAging, setApAging] = useState([]);
  const [cashflow, setCashflow] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [sumRes, arRes, apRes, cfRes] = await Promise.all([
        api.getSummary(),
        api.getArAging(),
        api.getApAging(),
        api.getMonthlyCashflow()
      ]);
      setSummary(sumRes);
      setArAging(arRes);
      setApAging(apRes);
      setCashflow(cfRes);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(num);
  };

  const AGING_COLORS = {
    'Current (Not Due)': '#10b981',
    '1-30 Days Overdue': '#eab308',
    '31-60 Days Overdue': '#f97316',
    '61-90 Days Overdue': '#ef4444',
    '90+ Days Overdue': '#b91c1c'
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-400">Loading Cashflow Analytics from PostgreSQL...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner / Problem Statement Resolution */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Executive Cash-Flow & Receivables Command Center</h1>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl">
              PostgreSQL-powered cash position monitoring with automated entity normalization, fuzzy alias resolution, and multi-spreadsheet invoice audit trail.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate('normalization')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center space-x-2 transition shadow-sm"
            >
              <Users className="w-4 h-4 text-emerald-400" />
              <span>Review Normalizations</span>
            </button>
            <button
              onClick={() => onNavigate('invoices')}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-bold flex items-center space-x-2 transition shadow-lg shadow-emerald-500/20"
            >
              <DollarSign className="w-4 h-4" />
              <span>Record Payment</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Net Working Capital */}
        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Net Cash Position</span>
            <div className={`p-2 rounded-xl ${Number(summary?.net_position) >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
              {Number(summary?.net_position) >= 0 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tracking-tight">{formatCurrency(summary?.net_position)}</div>
            <p className="text-xs text-slate-400 mt-1 flex items-center space-x-1">
              <span>Receivables minus Payables</span>
            </p>
          </div>
        </div>

        {/* Overdue Receivables */}
        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Overdue Receivables</span>
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-amber-400 tracking-tight">{formatCurrency(summary?.total_overdue_receivables)}</div>
            <p className="text-xs text-slate-400 mt-1">
              <span className="text-amber-400 font-semibold">{summary?.overdue_invoices_count}</span> of {summary?.active_invoices_count} unpaid invoices overdue
            </p>
          </div>
        </div>

        {/* Overdue Payables */}
        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Overdue Payables</span>
            <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-rose-400 tracking-tight">{formatCurrency(summary?.total_overdue_payables)}</div>
            <p className="text-xs text-slate-400 mt-1">
              <span className="text-rose-400 font-semibold">{summary?.overdue_bills_count}</span> supplier bills need payment
            </p>
          </div>
        </div>

        {/* Entity Deduplication & Duplicates */}
        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Data Cleanliness</span>
            <div className="p-2 rounded-xl bg-purple-500/15 text-purple-400">
              <Copy className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-purple-300 tracking-tight">{summary?.total_normalized_parties} Parties</div>
            <p className="text-xs text-slate-400 mt-1">
              <span className="text-purple-400 font-semibold">{summary?.flagged_duplicates_count}</span> duplicate invoices isolated
            </p>
          </div>
        </div>
      </div>

      {/* Main Cash Flow Inflow vs Outflow Chart */}
      <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold text-white">Monthly Cash Flow Movement (Inflows vs. Outflows)</h2>
            <p className="text-xs text-slate-400">Actual reconciled payments from bank & spreadsheet receipts</p>
          </div>
          <div className="flex items-center space-x-4 text-xs">
            <span className="flex items-center space-x-1.5 text-slate-300">
              <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
              <span>Inflow (Receipts)</span>
            </span>
            <span className="flex items-center space-x-1.5 text-slate-300">
              <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block" />
              <span>Outflow (Bill Payments)</span>
            </span>
            <span className="flex items-center space-x-1.5 text-slate-300">
              <span className="w-3 h-0.5 bg-teal-300 inline-block" />
              <span>Net Movement</span>
            </span>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={cashflow} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
              <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                formatter={(val) => [formatCurrency(val), '']}
              />
              <Bar dataKey="inflow" name="Inflows" fill="#10b981" radius={[4, 4, 0, 0]} barSize={24} />
              <Bar dataKey="outflow" name="Outflows" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={24} />
              <Line type="monotone" dataKey="net" name="Net Cashflow" stroke="#2dd4bf" strokeWidth={3} dot={{ r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Two Column Aging Breakdown: AR Aging & AP Aging */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Accounts Receivable Aging */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white">Accounts Receivable (AR) Aging Buckets</h3>
              <p className="text-xs text-slate-400">Uncollected customer invoices categorized by days past due</p>
            </div>
            <button
              onClick={() => onNavigate('invoices')}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-medium flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={arAging} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <YAxis dataKey="bucket" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} width={110} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val, name, item) => [`${formatCurrency(val)} (${item.payload.count} invoices)`, 'Balance']}
                />
                <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                  {arAging.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={AGING_COLORS[entry.bucket] || '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Accounts Payable Aging */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white">Accounts Payable (AP) Aging Buckets</h3>
              <p className="text-xs text-slate-400">Unpaid supplier bills & expenses categorized by due date</p>
            </div>
            <button
              onClick={() => onNavigate('bills')}
              className="text-xs text-rose-400 hover:text-rose-300 font-medium flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowDownRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={apAging} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <YAxis dataKey="bucket" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} width={110} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val, name, item) => [`${formatCurrency(val)} (${item.payload.count} bills)`, 'Balance']}
                />
                <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                  {apAging.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={AGING_COLORS[entry.bucket] || '#f43f5e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
