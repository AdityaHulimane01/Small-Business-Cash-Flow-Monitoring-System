import React, { useState, useEffect } from 'react';
import { 
  GitMerge, 
  Sparkles, 
  RefreshCw, 
  CheckCircle2, 
  Search, 
  Sliders, 
  Layers, 
  ArrowRight,
  Database,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { api } from '../services/api';

export default function NormalizationView() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningEtl, setRunningEtl] = useState(false);

  // Playground state
  const [testInput, setTestInput] = useState('Acme Corp.');
  const [threshold, setThreshold] = useState(80);
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await api.getNormalizationStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load normalization stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTestMatch = async (e) => {
    if (e) e.preventDefault();
    if (!testInput.trim()) return;
    try {
      setTesting(true);
      const result = await api.testFuzzyMatch(testInput.trim(), threshold);
      setTestResult(result);
    } catch (err) {
      alert('Error testing match: ' + err.message);
    } finally {
      setTesting(false);
    }
  };

  const handleRunEtl = async () => {
    if (!window.confirm('Run the end-to-end Data Ingestion & Fuzzy Normalization pipeline now?')) return;
    try {
      setRunningEtl(true);
      const res = await api.triggerETL();
      alert(`ETL Completed!\nProcessed: ${res.statistics.invoices_processed} Invoices, ${res.statistics.bills_processed} Bills.\nDuplicates Isolated: ${res.statistics.duplicates_detected}`);
      loadStats();
    } catch (err) {
      alert('Error executing ETL: ' + err.message);
    } finally {
      setRunningEtl(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Title & Pipeline Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded-full">
              Data Engineering Core
            </span>
          </div>
          <h2 className="text-xl font-bold text-white mt-1">Entity Resolution & Deduplication Pipeline</h2>
          <p className="text-xs text-slate-400">
            Resolves messy spreadsheet customer/vendor aliases into canonical records using token similarity & Levenshtein distance
          </p>
        </div>

        <button
          onClick={handleRunEtl}
          disabled={runningEtl}
          className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold rounded-xl text-xs flex items-center space-x-2 transition shadow-lg shadow-emerald-500/20 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${runningEtl ? 'animate-spin' : ''}`} />
          <span>{runningEtl ? 'Running Pipeline...' : 'Re-Run ETL Pipeline'}</span>
        </button>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-medium text-slate-400 uppercase">Canonical Entities</span>
          <div className="text-2xl font-bold text-white mt-1">{stats?.total_canonical_parties || 0}</div>
          <span className="text-[10px] text-emerald-400">Deduplicated master parties</span>
        </div>

        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-medium text-slate-400 uppercase">Aliases Resolved</span>
          <div className="text-2xl font-bold text-teal-300 mt-1">{stats?.total_aliases_mapped || 0}</div>
          <span className="text-[10px] text-teal-400">From multiple raw spreadsheets</span>
        </div>

        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-medium text-slate-400 uppercase">Fuzzy Match Rate</span>
          <div className="text-2xl font-bold text-amber-400 mt-1">
            {stats ? Math.round((stats.fuzzy_matches / (stats.total_aliases_mapped || 1)) * 100) : 0}%
          </div>
          <span className="text-[10px] text-amber-400">{stats?.fuzzy_matches || 0} resolved via string similarity</span>
        </div>

        <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-medium text-slate-400 uppercase">Duplicates Isolated</span>
          <div className="text-2xl font-bold text-purple-400 mt-1">{stats?.duplicate_invoices_isolated || 0}</div>
          <span className="text-[10px] text-purple-400">Excluded from cash distortion</span>
        </div>
      </div>

      {/* Interactive Fuzzy Normalization Playground */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800/70 to-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 text-teal-400 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Live Entity Resolution Playground</h3>
            <p className="text-xs text-slate-400">Test how raw inconsistent names from spreadsheets match canonical entities</p>
          </div>
        </div>

        <form onSubmit={handleTestMatch} className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <input
                type="text"
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder="Type a messy name, e.g. Acme Inc, GL Logistics, Tech Cloud..."
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="flex items-center space-x-2 w-full sm:w-auto bg-slate-950 px-3 py-2 border border-slate-700 rounded-xl text-xs">
              <Sliders className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-400">Threshold:</span>
              <span className="text-teal-400 font-mono font-bold">{threshold}%</span>
              <input
                type="range"
                min="50"
                max="95"
                step="5"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-20 accent-teal-500 cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={testing}
              className="w-full sm:w-auto px-5 py-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-2"
            >
              <Zap className="w-4 h-4" />
              <span>{testing ? 'Matching...' : 'Evaluate Match'}</span>
            </button>
          </div>
        </form>

        {/* Match Result Display */}
        {testResult && (
          <div className="mt-5 p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <span className="text-slate-400">Input String:</span>
                <span className="font-mono text-white bg-slate-800 px-2 py-0.5 rounded">"{testResult.input_raw_name}"</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-slate-400">Canonical Match:</span>
                <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {testResult.best_match ? testResult.best_match.canonical_name : 'No Match Above Threshold'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-slate-400">Similarity Score:</span>
                <span className={`font-mono font-bold px-2 py-0.5 rounded ${
                  (testResult.best_match?.score || 0) >= threshold 
                    ? 'bg-emerald-500/20 text-emerald-300' 
                    : 'bg-rose-500/20 text-rose-300'
                }`}>
                  {testResult.best_match ? `${testResult.best_match.score}%` : '0%'}
                </span>
              </div>
            </div>

            {/* Candidate list */}
            <div className="mt-3">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Top Scored Candidates:</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
                {testResult.all_candidates.map((c) => (
                  <div key={c.party_id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-200">{c.canonical_name}</div>
                      <div className="text-[10px] text-slate-400">{c.entity_type}</div>
                    </div>
                    <span className="font-mono font-bold text-slate-300 text-[11px]">{c.score}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Aliases Mapping Table */}
      <div className="bg-slate-800/40 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Resolved Spreadsheet Aliases & Mapping Table</h3>
            <p className="text-[11px] text-slate-400">Historical records of messy spreadsheet entity strings linked to master canonical IDs</p>
          </div>
          <span className="text-xs font-mono text-slate-400 bg-slate-900 px-3 py-1 rounded-full border border-slate-700">
            {stats?.recent_resolutions?.length || 0} Shown
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/60 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4 font-semibold">Raw Alias in File</th>
                <th className="py-3 px-4 font-semibold">Normalized Canonical Entity</th>
                <th className="py-3 px-4 font-semibold text-center">Confidence</th>
                <th className="py-3 px-4 font-semibold text-center">Resolution Technique</th>
                <th className="py-3 px-4 font-semibold">Source File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {stats?.recent_resolutions?.map((a, idx) => (
                <tr key={idx} className="hover:bg-slate-800/60 transition">
                  <td className="py-3 px-4 font-mono text-amber-300">{a.raw_name}</td>
                  <td className="py-3 px-4 font-bold text-white flex items-center space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{a.canonical_name}</span>
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-bold">
                    <span className="px-2 py-0.5 rounded-full bg-slate-900 text-emerald-400 border border-slate-700">
                      {Math.round(a.confidence_score * 100)}%
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                      a.match_method === 'EXACT' 
                        ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                        : a.match_method === 'FUZZY'
                        ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                        : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                    }`}>
                      {a.match_method}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">{a.source_file || 'Spreadsheet'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
