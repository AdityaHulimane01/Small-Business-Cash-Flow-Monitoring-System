import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Clock,
  Copy,
  Layers,
  ShieldCheck,
  Activity,
  PieChart as PieIcon,
  Users,
  CreditCard,
  History,
  Search,
  GitMerge,
  FileWarning,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
  ScatterChart,
  Scatter,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from 'recharts';
import { api } from '../services/api';

const AGING_COLORS = {
  'Current (Not Due)': '#10b981',
  '1-30 Days Overdue': '#eab308',
  '31-60 Days Overdue': '#f97316',
  '61-90 Days Overdue': '#ef4444',
  '90+ Days Overdue': '#b91c1c',
};

const CATEGORY_COLORS = ['#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899', '#3b82f6'];
const METHOD_COLORS = {
  EXACT: '#10b981',
  FUZZY: '#8b5cf6',
  MANUAL: '#f59e0b',
  MANUAL_MERGE: '#06b6d4',
};

export default function Dashboard({ refreshTrigger = 0 }) {
  const [summary, setSummary] = useState(null);
  const [arAging, setArAging] = useState([]);
  const [apAging, setApAging] = useState([]);
  const [cashflow, setCashflow] = useState([]);
  const [cumulativeCashflow, setCumulativeCashflow] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [topParties, setTopParties] = useState({ customers: [], vendors: [] });
  const [riskMatrix, setRiskMatrix] = useState([]);
  const [pipelineQuality, setPipelineQuality] = useState(null);
  const [auditData, setAuditData] = useState({ total_events: 0, event_summary: [], logs: [] });
  const [overdueData, setOverdueData] = useState({ overdue_receivables: [], overdue_payables: [] });
  const [entityMappings, setEntityMappings] = useState([]);
  const [watchlistTab, setWatchlistTab] = useState('ar');
  const [auditEventFilter, setAuditEventFilter] = useState('ALL');
  const [auditSearch, setAuditSearch] = useState('');
  const [partyMode, setPartyMode] = useState('customers');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, [refreshTrigger]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [
        sumRes,
        arRes,
        apRes,
        cfRes,
        cumRes,
        catRes,
        pmRes,
        tpRes,
        rmRes,
        pqRes,
        audRes,
        ovRes,
        mapRes,
      ] = await Promise.all([
        api.getSummary(),
        api.getArAging(),
        api.getApAging(),
        api.getMonthlyCashflow(),
        api.getCumulativeCashflow(),
        api.getExpenseCategories(),
        api.getPaymentMethods(),
        api.getTopParties(7),
        api.getArRiskMatrix(),
        api.getPipelineQuality(),
        api.getAuditTrail({ limit: 80 }),
        api.getOverdueItems(),
        api.getEntityMappings(),
      ]);

      setSummary(sumRes);
      setArAging(
        (arRes || []).map((d) => ({
          ...d,
          amount: Number(d.amount) || 0,
          count: Number(d.count) || 0,
        }))
      );
      setApAging(
        (apRes || []).map((d) => ({
          ...d,
          amount: Number(d.amount) || 0,
          count: Number(d.count) || 0,
        }))
      );
      setCashflow(
        (cfRes || []).map((d) => ({
          ...d,
          inflow: Number(d.inflow) || 0,
          outflow: Number(d.outflow) || 0,
          net: Number(d.net) || 0,
        }))
      );
      setCumulativeCashflow(
        (cumRes || []).map((d) => ({
          ...d,
          cumulative_inflow: Number(d.cumulative_inflow) || 0,
          cumulative_outflow: Number(d.cumulative_outflow) || 0,
          cumulative_net: Number(d.cumulative_net) || 0,
        }))
      );
      setExpenseCategories(
        (catRes || []).map((d) => ({
          ...d,
          total_amount: Number(d.total_amount) || 0,
          paid_amount: Number(d.paid_amount) || 0,
          unpaid_amount: Number(d.unpaid_amount) || 0,
        }))
      );
      setPaymentMethods(
        (pmRes || []).map((d) => ({
          ...d,
          methodLabel: d.method.replace('_', ' '),
          inflow_amount: Number(d.inflow_amount) || 0,
          outflow_amount: Number(d.outflow_amount) || 0,
          total_amount: Number(d.total_amount) || 0,
        }))
      );
      setTopParties({
        customers: (tpRes?.customers || []).map((d) => ({
          ...d,
          shortName: d.party_name.length > 18 ? `${d.party_name.slice(0, 16)}…` : d.party_name,
          paid_amount: Number(d.paid_amount) || 0,
          balance_due: Number(d.balance_due) || 0,
          total_amount: Number(d.total_amount) || 0,
        })),
        vendors: (tpRes?.vendors || []).map((d) => ({
          ...d,
          shortName: d.party_name.length > 18 ? `${d.party_name.slice(0, 16)}…` : d.party_name,
          paid_amount: Number(d.paid_amount) || 0,
          balance_due: Number(d.balance_due) || 0,
          total_amount: Number(d.total_amount) || 0,
        })),
      });
      setRiskMatrix(
        (rmRes || []).map((d) => ({
          ...d,
          days_overdue: Number(d.days_overdue) || 0,
          balance_due: Number(d.balance_due) || 0,
          total_amount: Number(d.total_amount) || 0,
        }))
      );
      setPipelineQuality(pqRes);
      setAuditData(audRes || { total_events: 0, event_summary: [], logs: [] });
      setOverdueData(ovRes || { overdue_receivables: [], overdue_payables: [] });
      setEntityMappings(mapRes || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError(err.message || 'Unable to connect to analytics backend.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  };

  const formatShortINR = (val) => {
    const num = Number(val) || 0;
    if (Math.abs(num) >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
    if (Math.abs(num) >= 1000) return `₹${(num / 1000).toFixed(0)}k`;
    return `₹${num}`;
  };

  // Combine AR & AP aging buckets for RadarChart comparison
  const radarBuckets = [
    'Current (Not Due)',
    '1-30 Days Overdue',
    '31-60 Days Overdue',
    '61-90 Days Overdue',
    '90+ Days Overdue',
  ];
  const radarData = radarBuckets.map((bucket) => {
    const arItem = arAging.find((x) => x.bucket === bucket);
    const apItem = apAging.find((x) => x.bucket === bucket);
    return {
      bucket: bucket.replace(' Overdue', '').replace(' (Not Due)', ''),
      Receivables: arItem ? arItem.amount : 0,
      Payables: apItem ? apItem.amount : 0,
    };
  });

  const totalCategorySpend = expenseCategories.reduce((acc, cur) => acc + cur.total_amount, 0);
  const activePartyData = partyMode === 'customers' ? topParties.customers : topParties.vendors;

  const filteredAuditLogs = (auditData?.logs || []).filter((log) => {
    const matchesEvent = auditEventFilter === 'ALL' || log.event_type === auditEventFilter;
    const q = auditSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (log.invoice_number || '').toLowerCase().includes(q) ||
      (log.customer_name || '').toLowerCase().includes(q) ||
      (log.details || '').toLowerCase().includes(q);
    return matchesEvent && matchesQuery;
  });

  const AUDIT_BADGE = {
    CREATED: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    PAYMENT_APPLIED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    DUPLICATE_FLAGGED: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    STATUS_CHANGED: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    UPDATED: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-400">Loading Visual Analytics from Supabase PostgreSQL...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-950/30 border border-rose-800/60 rounded-2xl p-6 text-center my-8">
        <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto mb-2" />
        <h2 className="text-lg font-bold text-white">Analytics Connection Issue</h2>
        <p className="text-sm text-rose-300 mt-1">{error}</p>
        <button
          onClick={loadDashboardData}
          className="mt-4 px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white rounded-xl text-xs font-semibold transition"
        >
          Retry Supabase Sync
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Executive Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-56 h-56 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-400 mb-2">
              <Activity className="w-3.5 h-3.5" />
              <span>Data Engineering & Visualization Project</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Small Business Cash-Flow & Receivables Analytics Dashboard
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-3xl">
              Live BI visualizations powered by Supabase PostgreSQL 17 analytical views, SQL window functions, RapidFuzz entity resolution, and automated ETL pipelines.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300">
              <span className="text-slate-500 block text-[10px] uppercase">Total Receivables</span>
              <span className="font-bold text-emerald-400">{formatCurrency(summary?.total_receivables)}</span>
            </div>
            <div className="px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300">
              <span className="text-slate-500 block text-[10px] uppercase">Total Payables</span>
              <span className="font-bold text-rose-400">{formatCurrency(summary?.total_payables)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Net Cash Position</span>
            <div className={`p-2 rounded-xl ${Number(summary?.net_position) >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
              {Number(summary?.net_position) >= 0 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white tracking-tight">{formatCurrency(summary?.net_position)}</div>
            <p className="text-xs text-slate-400 mt-1">Open Receivables minus Payables</p>
          </div>
        </div>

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
              <span className="text-rose-400 font-semibold">{summary?.overdue_bills_count}</span> of {summary?.active_bills_count} supplier bills overdue
            </p>
          </div>
        </div>

        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">ETL Data Cleanliness</span>
            <div className="p-2 rounded-xl bg-purple-500/15 text-purple-400">
              <Copy className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-purple-300 tracking-tight">{summary?.total_normalized_parties} Canonical Parties</div>
            <p className="text-xs text-slate-400 mt-1">
              <span className="text-purple-400 font-semibold">{summary?.flagged_duplicates_count}</span> duplicate invoices isolated
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 1: Monthly Composed Cashflow + Cumulative Area Trajectory */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Composed Chart */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">Composed Bar + Line</span>
              <h2 className="text-base font-bold text-white">Monthly Cash Flow (Inflows vs. Outflows)</h2>
              <p className="text-xs text-slate-400">Reconciled monthly payment movements and net balance</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={cashflow} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={formatShortINR} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val) => [formatCurrency(val), '']}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="inflow" name="Inflows" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="outflow" name="Outflows" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} />
                <Line type="monotone" dataKey="net" name="Net Cashflow" stroke="#2dd4bf" strokeWidth={3} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Gradient Area Chart (Window Functions) */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">Area Chart • SQL Window Function</span>
              <h2 className="text-base font-bold text-white">Cumulative Liquidity Trajectory</h2>
              <p className="text-xs text-slate-400">Running totals via PostgreSQL SUM() OVER (ORDER BY month)</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cumulativeCashflow} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradInflow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="gradOutflow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="gradNet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={formatShortINR} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val) => [formatCurrency(val), '']}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="cumulative_inflow" name="Cumulative Inflow" stroke="#10b981" strokeWidth={2} fill="url(#gradInflow)" />
                <Area type="monotone" dataKey="cumulative_outflow" name="Cumulative Outflow" stroke="#f43f5e" strokeWidth={2} fill="url(#gradOutflow)" />
                <Area type="monotone" dataKey="cumulative_net" name="Cumulative Net" stroke="#38bdf8" strokeWidth={2.5} fill="url(#gradNet)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 2: Aging Buckets (Horizontal Bars) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 3: AR Aging */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">Horizontal Bar Chart</span>
            <h3 className="text-base font-bold text-white">Accounts Receivable (AR) Aging Buckets</h3>
            <p className="text-xs text-slate-400">Uncollected customer invoices categorized by days past due</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={arAging} layout="vertical" margin={{ top: 5, right: 30, left: 30, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={formatShortINR} />
                <YAxis dataKey="bucket" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} width={115} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val, name, item) => [`${formatCurrency(val)} (${item.payload.count} invoices)`, 'Balance Due']}
                />
                <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
                  {arAging.map((entry, index) => (
                    <Cell key={`ar-cell-${index}`} fill={AGING_COLORS[entry.bucket] || '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: AP Aging */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-400">Horizontal Bar Chart</span>
            <h3 className="text-base font-bold text-white">Accounts Payable (AP) Aging Buckets</h3>
            <p className="text-xs text-slate-400">Unpaid supplier bills categorized by days past due</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={apAging} layout="vertical" margin={{ top: 5, right: 30, left: 30, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={formatShortINR} />
                <YAxis dataKey="bucket" type="category" stroke="#94a3b8" fontSize={11} tickLine={false} width={115} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val, name, item) => [`${formatCurrency(val)} (${item.payload.count} bills)`, 'Balance Due']}
                />
                <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
                  {apAging.map((entry, index) => (
                    <Cell key={`ap-cell-${index}`} fill={AGING_COLORS[entry.bucket] || '#f43f5e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 3: Scatter Risk Matrix + Radar AR/AP Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 5: Scatter / Bubble Chart */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-orange-400">Scatter / Bubble Plot</span>
            <h3 className="text-base font-bold text-white">Receivables Risk Matrix (Overdue Days vs. Balance)</h3>
            <p className="text-xs text-slate-400">Identifies high-value overdue invoice outliers (bubble size = invoice value)</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis
                  type="number"
                  dataKey="days_overdue"
                  name="Days Overdue"
                  unit="d"
                  stroke="#94a3b8"
                  fontSize={11}
                />
                <YAxis
                  type="number"
                  dataKey="balance_due"
                  name="Balance Due"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickFormatter={formatShortINR}
                />
                <ZAxis type="number" dataKey="total_amount" range={[70, 420]} name="Total Amount" />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const item = payload[0].payload;
                    return (
                      <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs shadow-xl">
                        <p className="font-bold text-white">{item.invoice_number} — {item.customer_name}</p>
                        <p className="text-slate-300 mt-1">Balance Due: <span className="font-semibold text-amber-400">{formatCurrency(item.balance_due)}</span></p>
                        <p className="text-slate-400">Days Overdue: {item.days_overdue} days</p>
                        <p className="text-slate-400">Bucket: {item.aging_bucket}</p>
                      </div>
                    );
                  }}
                />
                <Scatter name="Open Invoices" data={riskMatrix}>
                  {riskMatrix.map((entry, idx) => (
                    <Cell key={`rm-${idx}`} fill={AGING_COLORS[entry.aging_bucket] || '#f59e0b'} fillOpacity={0.85} />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 6: Radar Chart */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400">Radar / Spider Chart</span>
            <h3 className="text-base font-bold text-white">AR vs. AP Aging Exposure Profile</h3>
            <p className="text-xs text-slate-400">Multi-axis comparison of Receivables vs. Payables across aging intervals</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="bucket" stroke="#94a3b8" fontSize={11} />
                <PolarRadiusAxis stroke="#64748b" fontSize={10} tickFormatter={formatShortINR} />
                <Radar name="Receivables (AR)" dataKey="Receivables" stroke="#10b981" fill="#10b981" fillOpacity={0.35} />
                <Radar name="Payables (AP)" dataKey="Payables" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.35} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val) => [formatCurrency(val), '']}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 4: Expense Category Donut + Top Counterparties Stacked Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 7: Donut / Pie Chart */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">Donut Chart</span>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-cyan-400" />
                <span>Operating Payables by Expense Category</span>
              </h3>
              <p className="text-xs text-slate-400">Cost distribution across vendor bill categories</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-500 uppercase block">Total Billed</span>
              <span className="text-sm font-bold text-white">{formatCurrency(totalCategorySpend)}</span>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseCategories}
                  dataKey="total_amount"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={96}
                  paddingAngle={3}
                >
                  {expenseCategories.map((entry, idx) => (
                    <Cell key={`cat-${idx}`} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val, name, item) => [
                    `${formatCurrency(val)} (${item.payload.bill_count} bills)`,
                    name,
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 8: Stacked Bar Chart with Customer/Vendor Toggle */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">Stacked Bar Chart</span>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Top Counterparties Exposure</span>
              </h3>
              <p className="text-xs text-slate-400">Paid vs. remaining unpaid balance per canonical entity</p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-700 self-start">
              <button
                onClick={() => setPartyMode('customers')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  partyMode === 'customers' ? 'bg-emerald-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                Customers (AR)
              </button>
              <button
                onClick={() => setPartyMode('vendors')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  partyMode === 'vendors' ? 'bg-rose-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Vendors (AP)
              </button>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activePartyData} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={formatShortINR} />
                <YAxis dataKey="shortName" type="category" stroke="#94a3b8" fontSize={11} width={120} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val) => [formatCurrency(val), '']}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="paid_amount" stackId="a" name="Settled / Paid" fill="#10b981" />
                <Bar dataKey="balance_due" stackId="a" name="Balance Due" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 5: Payment Channels & Data Engineering ETL Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 9: Payment Channel Grouped Bar */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-400">Grouped Bar Chart</span>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-teal-400" />
              <span>Payment Channels Volume</span>
            </h3>
            <p className="text-xs text-slate-400">Inflows vs. Outflows across payment methods</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentMethods} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="methodLabel" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={formatShortINR} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val) => [formatCurrency(val), '']}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="inflow_amount" name="Inflow" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outflow_amount" name="Outflow" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 10A: Entity Resolution Method Donut */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-400">Data Engineering • Donut</span>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-purple-400" />
              <span>Entity Resolution Methods</span>
            </h3>
            <p className="text-xs text-slate-400">
              {pipelineQuality?.total_aliases || 0} raw aliases mapped to {pipelineQuality?.total_parties || 0} canonical entities
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pipelineQuality?.resolution_breakdown || []}
                  dataKey="count"
                  nameKey="method"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {(pipelineQuality?.resolution_breakdown || []).map((entry, idx) => (
                    <Cell key={`res-${idx}`} fill={METHOD_COLORS[entry.method] || '#38bdf8'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val, name, item) => [`${val} aliases (Avg Conf: ${item.payload.avg_confidence}%)`, name]}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 10B: RapidFuzz Confidence Histogram */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-400">Data Engineering • Histogram</span>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              <span>Match Confidence Distribution</span>
            </h3>
            <p className="text-xs text-slate-400">RapidFuzz Token Set/Sort similarity score distribution</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineQuality?.confidence_histogram || []} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="range_label" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val) => [`${val} aliases`, 'Count']}
                />
                <Bar dataKey="count" name="Mapped Aliases" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* SECTION 6: Overdue Receivables, Overdue Payables & Normalized Entity References */}
      <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
              Actionable Risk & Entity Normalization Ledger
            </span>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <FileWarning className="w-4 h-4 text-amber-400" />
              <span>Overdue Receivables, Overdue Payables & Normalized Entity Mappings</span>
            </h3>
            <p className="text-xs text-slate-400">
              Drill-down records from PostgreSQL analytical views and RapidFuzz canonical entity resolution
            </p>
          </div>
          <div className="inline-flex flex-wrap rounded-xl bg-slate-900 p-1 border border-slate-700 self-start">
            <button
              onClick={() => setWatchlistTab('ar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                watchlistTab === 'ar' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Overdue Receivables ({overdueData?.overdue_receivables?.length || 0})
            </button>
            <button
              onClick={() => setWatchlistTab('ap')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                watchlistTab === 'ap' ? 'bg-rose-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Overdue Payables ({overdueData?.overdue_payables?.length || 0})
            </button>
            <button
              onClick={() => setWatchlistTab('entities')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                watchlistTab === 'entities' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Normalized Entities ({entityMappings.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-80 overflow-y-auto rounded-xl border border-slate-800">
          {watchlistTab === 'ar' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-900/90 text-slate-400 sticky top-0 uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Canonical Customer</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-right">Days Overdue</th>
                  <th className="py-3 px-4">Aging Bucket</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {(overdueData?.overdue_receivables || []).map((row) => (
                  <tr key={row.invoice_id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-mono font-semibold text-white">{row.invoice_number}</td>
                    <td className="py-2.5 px-4 text-slate-200">{row.customer_name}</td>
                    <td className="py-2.5 px-4 text-slate-400">{row.due_date}</td>
                    <td className="py-2.5 px-4 text-right text-slate-300">{formatCurrency(row.total_amount)}</td>
                    <td className="py-2.5 px-4 text-right font-bold text-amber-400">{formatCurrency(row.balance_due)}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-rose-400">{row.days_overdue}d</td>
                    <td className="py-2.5 px-4">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                        style={{
                          backgroundColor: `${AGING_COLORS[row.aging_bucket] || '#f59e0b'}22`,
                          color: AGING_COLORS[row.aging_bucket] || '#f59e0b',
                        }}
                      >
                        {row.aging_bucket}
                      </span>
                    </td>
                  </tr>
                ))}
                {(overdueData?.overdue_receivables || []).length === 0 && (
                  <tr>
                    <td colSpan="7" className="py-6 text-center text-slate-500">No overdue receivables found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {watchlistTab === 'ap' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-900/90 text-slate-400 sticky top-0 uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Bill #</th>
                  <th className="py-3 px-4">Canonical Vendor</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Balance Due</th>
                  <th className="py-3 px-4 text-right">Days Overdue</th>
                  <th className="py-3 px-4">Aging Bucket</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {(overdueData?.overdue_payables || []).map((row) => (
                  <tr key={row.bill_id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-mono font-semibold text-white">{row.bill_number}</td>
                    <td className="py-2.5 px-4 text-slate-200">{row.vendor_name}</td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-medium">
                        {row.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">{row.due_date}</td>
                    <td className="py-2.5 px-4 text-right font-bold text-rose-400">{formatCurrency(row.balance_due)}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-rose-400">{row.days_overdue}d</td>
                    <td className="py-2.5 px-4">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                        style={{
                          backgroundColor: `${AGING_COLORS[row.aging_bucket] || '#f43f5e'}22`,
                          color: AGING_COLORS[row.aging_bucket] || '#f43f5e',
                        }}
                      >
                        {row.aging_bucket}
                      </span>
                    </td>
                  </tr>
                ))}
                {(overdueData?.overdue_payables || []).length === 0 && (
                  <tr>
                    <td colSpan="7" className="py-6 text-center text-slate-500">No overdue payables found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {watchlistTab === 'entities' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-900/90 text-slate-400 sticky top-0 uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Raw Spreadsheet Name</th>
                  <th className="py-3 px-4">Normalized Canonical Entity</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Match Method</th>
                  <th className="py-3 px-4 text-right">Confidence</th>
                  <th className="py-3 px-4">Source File</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {entityMappings.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-mono text-slate-300">{m.raw_name}</td>
                    <td className="py-2.5 px-4 font-semibold text-emerald-400 flex items-center gap-1.5">
                      <GitMerge className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      <span>{m.canonical_name}</span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">{m.entity_type}</td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          m.match_method === 'FUZZY'
                            ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {m.match_method}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-white">{m.confidence_score}%</td>
                    <td className="py-2.5 px-4 text-slate-400 font-mono text-[11px]">{m.source_file || 'spreadsheet'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* SECTION 7: Invoice-Level Audit Trail & Event Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Audit Event Breakdown BarChart */}
        <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">Audit Telemetry • Bar Chart</span>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-sky-400" />
              <span>Audit Events Breakdown</span>
            </h3>
            <p className="text-xs text-slate-400">
              {auditData?.total_events || 0} immutable invoice-level events logged in PostgreSQL
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={auditData?.event_summary || []} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="event_type" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(val) => [`${val} events`, 'Count']}
                />
                <Bar dataKey="count" name="Audit Events" radius={[6, 6, 0, 0]}>
                  {(auditData?.event_summary || []).map((entry, idx) => (
                    <Cell
                      key={`aud-${idx}`}
                      fill={
                        entry.event_type === 'PAYMENT_APPLIED'
                          ? '#10b981'
                          : entry.event_type === 'DUPLICATE_FLAGGED'
                          ? '#f43f5e'
                          : '#38bdf8'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Searchable Invoice-Level Audit Trail Table */}
        <div className="lg:col-span-2 bg-slate-800/50 border border-slate-800 rounded-2xl p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">Governance & Traceability</span>
              <h3 className="text-base font-bold text-white">Invoice-Level Audit Trail</h3>
              <p className="text-xs text-slate-400">
                Tracks invoice ingestion, fuzzy customer mapping, duplicate detection & payment applications
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter INV# or customer..."
                  className="pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 w-44"
                />
              </div>
              <select
                value={auditEventFilter}
                onChange={(e) => setAuditEventFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Events</option>
                <option value="CREATED">CREATED</option>
                <option value="PAYMENT_APPLIED">PAYMENT_APPLIED</option>
                <option value="DUPLICATE_FLAGGED">DUPLICATE_FLAGGED</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto max-h-64 overflow-y-auto rounded-xl border border-slate-800 flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-900/90 text-slate-400 sticky top-0 uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Invoice #</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Event</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3">Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredAuditLogs.slice(0, 40).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/40">
                    <td className="py-2 px-3 font-mono font-semibold text-white whitespace-nowrap">
                      {log.invoice_number}
                    </td>
                    <td className="py-2 px-3 text-slate-300 whitespace-nowrap">{log.customer_name}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          AUDIT_BADGE[log.event_type] || 'bg-slate-700 text-slate-300 border-slate-600'
                        }`}
                      >
                        {log.event_type}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-400 whitespace-nowrap">
                      {log.old_status ? `${log.old_status} → ${log.new_status}` : log.new_status || '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-slate-200 whitespace-nowrap">
                      {log.amount_change !== null && log.amount_change !== undefined
                        ? formatCurrency(log.amount_change)
                        : '—'}
                    </td>
                    <td className="py-2 px-3 text-slate-400 max-w-xs truncate" title={log.details || ''}>
                      {log.details}
                    </td>
                  </tr>
                ))}
                {filteredAuditLogs.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-6 text-center text-slate-500">
                      No matching audit events found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
