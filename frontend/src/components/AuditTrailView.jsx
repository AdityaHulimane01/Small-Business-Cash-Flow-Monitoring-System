import React, { useState, useEffect } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  DollarSign, 
  FileText,
  User,
  ArrowRight
} from 'lucide-react';
import { api } from '../services/api';

export default function AuditTrailView({ selectedInvoiceId, onClearSelectedInvoice }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [eventTypeFilter, setEventTypeFilter] = useState('');
  const [invoiceIdInput, setInvoiceIdInput] = useState(selectedInvoiceId || '');

  useEffect(() => {
    loadLogs();
  }, [eventTypeFilter, selectedInvoiceId]);

  const loadLogs = async () => {
    try {
      setLoading(true);
      let data;
      if (selectedInvoiceId) {
        data = await api.getInvoiceAuditTrail(selectedInvoiceId);
      } else {
        data = await api.getAuditLogs({
          event_type: eventTypeFilter || undefined
        });
      }
      setLogs(data);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const getEventIcon = (type) => {
    switch (type) {
      case 'CREATED':
        return <FileText className="w-4 h-4 text-blue-400" />;
      case 'PAYMENT_APPLIED':
        return <DollarSign className="w-4 h-4 text-emerald-400" />;
      case 'DUPLICATE_FLAGGED':
        return <AlertTriangle className="w-4 h-4 text-purple-400" />;
      case 'STATUS_CHANGED':
        return <History className="w-4 h-4 text-amber-400" />;
      default:
        return <Clock className="w-4 h-4 text-slate-400" />;
    }
  };

  const getEventBadgeClass = (type) => {
    switch (type) {
      case 'CREATED':
        return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
      case 'PAYMENT_APPLIED':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'DUPLICATE_FLAGGED':
        return 'bg-purple-500/15 text-purple-400 border-purple-500/30';
      case 'STATUS_CHANGED':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Invoice-Level Audit Trail</h2>
          <p className="text-xs text-slate-400">
            Immutable chronologically ordered event logs tracking invoice creation, payments, adjustments, and status transitions
          </p>
        </div>

        {selectedInvoiceId && (
          <div className="flex items-center space-x-2 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl text-xs">
            <span className="text-slate-400">Filtered by Invoice ID:</span>
            <span className="font-mono font-bold text-emerald-400">#{selectedInvoiceId}</span>
            <button
              onClick={onClearSelectedInvoice}
              className="ml-2 text-slate-400 hover:text-white font-bold"
            >
              × Clear
            </button>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3 text-xs">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-slate-400">Filter Event Type:</span>
          <select
            value={eventTypeFilter}
            onChange={(e) => setEventTypeFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="">All Events</option>
            <option value="CREATED">Created</option>
            <option value="PAYMENT_APPLIED">Payment Applied</option>
            <option value="DUPLICATE_FLAGGED">Duplicate Flagged</option>
            <option value="STATUS_CHANGED">Status Changed</option>
            <option value="UPDATED">Updated</option>
          </select>
        </div>

        <span className="text-xs font-mono text-slate-400">
          Showing {logs.length} audit entries
        </span>
      </div>

      {/* Timeline List */}
      <div className="bg-slate-800/40 border border-slate-800 rounded-2xl p-6 shadow-xl">
        {loading ? (
          <div className="py-12 text-center text-slate-400 text-xs">Loading audit trail...</div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">No audit events found.</div>
        ) : (
          <div className="relative border-l-2 border-slate-700 ml-4 space-y-6">
            {logs.map((log) => (
              <div key={log.id} className="relative pl-6 group">
                {/* Node icon */}
                <div className="absolute -left-[17px] top-1 w-8 h-8 rounded-full bg-slate-900 border-2 border-slate-700 flex items-center justify-center group-hover:border-emerald-500 transition">
                  {getEventIcon(log.event_type)}
                </div>

                {/* Event Card */}
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${getEventBadgeClass(log.event_type)}`}>
                        {log.event_type}
                      </span>
                      <span className="font-mono font-bold text-white text-xs">
                        {log.invoice_number ? `Invoice #${log.invoice_number}` : `Invoice ID ${log.invoice_id}`}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3 text-[11px] text-slate-400">
                      <span className="flex items-center space-x-1">
                        <User className="w-3 h-3 text-slate-500" />
                        <span>{log.action_by}</span>
                      </span>
                      <span>•</span>
                      <span className="font-mono text-slate-400">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Details text */}
                  <div className="mt-2.5 text-xs text-slate-300 leading-relaxed">
                    {log.details}
                  </div>

                  {/* Status transition chips if available */}
                  {(log.old_status || log.new_status) && (
                    <div className="mt-2.5 flex items-center space-x-2 text-[11px]">
                      <span className="text-slate-400">Status shift:</span>
                      {log.old_status && (
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                          {log.old_status}
                        </span>
                      )}
                      <ArrowRight className="w-3 h-3 text-slate-500" />
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono border border-emerald-500/30">
                        {log.new_status}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
