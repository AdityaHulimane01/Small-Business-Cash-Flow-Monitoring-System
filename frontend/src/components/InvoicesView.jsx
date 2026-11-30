import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  DollarSign, 
  History, 
  AlertTriangle, 
  Trash2, 
  Edit2, 
  CheckCircle,
  X,
  Calendar,
  CreditCard
} from 'lucide-react';
import { api } from '../services/api';

export default function InvoicesView({ onSelectAuditInvoice }) {
  const [invoices, setInvoices] = useState([]);
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [hideDuplicates, setHideDuplicates] = useState(false);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const [paymentRef, setPaymentRef] = useState('');

  // New Invoice Form state
  const [newInvoice, setNewInvoice] = useState({
    invoice_number: '',
    party_id: '',
    issue_date: new Date().toISOString().split('T')[0],
    due_date: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
    total_amount: '',
    notes: ''
  });

  useEffect(() => {
    loadInvoices();
    loadParties();
  }, [statusFilter, hideDuplicates]);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const data = await api.getInvoices({
        status: statusFilter || undefined,
        search: searchTerm || undefined,
        include_duplicates: !hideDuplicates
      });
      setInvoices(data);
    } catch (err) {
      console.error('Failed to load invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadParties = async () => {
    try {
      const data = await api.getParties();
      setParties(data);
      if (data.length > 0 && !newInvoice.party_id) {
        setNewInvoice(prev => ({ ...prev, party_id: data[0].id }));
      }
    } catch (err) {
      console.error('Failed to load parties:', err);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadInvoices();
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.createInvoice({
        ...newInvoice,
        party_id: parseInt(newInvoice.party_id),
        total_amount: parseFloat(newInvoice.total_amount)
      });
      setShowCreateModal(false);
      setNewInvoice({
        invoice_number: '',
        party_id: parties[0]?.id || '',
        issue_date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
        total_amount: '',
        notes: ''
      });
      loadInvoices();
    } catch (err) {
      alert('Error creating invoice: ' + err.message);
    }
  };

  const handleRecordPaymentSubmit = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    try {
      await api.recordInvoicePayment(selectedInvoice.id, {
        amount: parseFloat(paymentAmount),
        payment_method: paymentMethod,
        reference_no: paymentRef,
        notes: 'Manual payment recorded via web dashboard'
      });
      setShowPaymentModal(false);
      setSelectedInvoice(null);
      setPaymentAmount('');
      setPaymentRef('');
      loadInvoices();
    } catch (err) {
      alert('Error recording payment: ' + err.message);
    }
  };

  const handleDelete = async (id, invNum) => {
    if (!window.confirm(`Are you sure you want to delete Invoice #${invNum}?`)) return;
    try {
      await api.deleteInvoice(id);
      loadInvoices();
    } catch (err) {
      alert('Error deleting invoice: ' + err.message);
    }
  };

  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
  };

  const getStatusBadge = (status, isDuplicate) => {
    if (isDuplicate) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-500/15 text-purple-400 border border-purple-500/30">
          <AlertTriangle className="w-3 h-3" />
          <span>DUPLICATE</span>
        </span>
      );
    }
    switch (status) {
      case 'PAID':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">PAID</span>;
      case 'PARTIALLY_PAID':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/15 text-teal-300 border border-teal-500/30">PARTIAL</span>;
      case 'OVERDUE':
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">OVERDUE</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Receivables & Invoices Management</h2>
          <p className="text-xs text-slate-400">Track customer billings, reconcile incoming cash payments, and audit revisions</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs flex items-center space-x-2 transition shadow-lg shadow-emerald-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Invoice</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="flex-1 flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by invoice #, customer name, notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button type="submit" className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold rounded-xl transition">
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          {/* Status filter */}
          <div className="flex items-center space-x-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
            >
              <option value="">All Statuses</option>
              <option value="OVERDUE">Overdue Only</option>
              <option value="SENT">Sent / Unpaid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PAID">Paid</option>
            </select>
          </div>

          {/* Toggle duplicates */}
          <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl">
            <input
              type="checkbox"
              checked={hideDuplicates}
              onChange={(e) => setHideDuplicates(e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-emerald-500 focus:ring-0"
            />
            <span>Filter Out Duplicates</span>
          </label>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-slate-800/40 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/60 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Invoice #</th>
                <th className="py-3.5 px-4 font-semibold">Normalized Customer</th>
                <th className="py-3.5 px-4 font-semibold">Issue Date</th>
                <th className="py-3.5 px-4 font-semibold">Due Date</th>
                <th className="py-3.5 px-4 font-semibold text-right">Total Amount</th>
                <th className="py-3.5 px-4 font-semibold text-right">Balance Due</th>
                <th className="py-3.5 px-4 font-semibold text-center">Status</th>
                <th className="py-3.5 px-4 font-semibold text-center">Audit & Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">Loading invoices...</td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">No invoices match the filter criteria.</td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const balance = Number(inv.total_amount) - Number(inv.paid_amount);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-800/60 transition group">
                      <td className="py-3.5 px-4 font-mono font-bold text-white flex items-center space-x-2">
                        <span>{inv.invoice_number}</span>
                        {inv.is_duplicate && (
                          <span title="Duplicate Invoice Flagged by Pipeline" className="text-purple-400 cursor-help">
                            <AlertTriangle className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-300">{inv.customer_name}</td>
                      <td className="py-3.5 px-4 text-slate-400">{inv.issue_date}</td>
                      <td className="py-3.5 px-4 text-slate-400">{inv.due_date}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold">{formatCurrency(inv.total_amount)}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-300">
                        {formatCurrency(balance)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {getStatusBadge(inv.status, inv.is_duplicate)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center space-x-2">
                          {/* Record Payment Button */}
                          {balance > 0 && (
                            <button
                              onClick={() => {
                                setSelectedInvoice(inv);
                                setPaymentAmount(balance.toFixed(2));
                                setShowPaymentModal(true);
                              }}
                              title="Record Inflow Payment"
                              className="p-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg transition"
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {/* View Audit Trail */}
                          <button
                            onClick={() => onSelectAuditInvoice(inv.id)}
                            title="View Invoice Audit Trail"
                            className="p-1.5 bg-slate-700/60 hover:bg-slate-700 text-slate-300 rounded-lg transition"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(inv.id, inv.invoice_number)}
                            title="Delete Invoice"
                            className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {showPaymentModal && selectedInvoice && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button 
              onClick={() => setShowPaymentModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Record Customer Payment</h3>
                <p className="text-xs text-slate-400">Invoice #{selectedInvoice.invoice_number} ({selectedInvoice.customer_name})</p>
              </div>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Payment Amount ($ USD)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="BANK_TRANSFER">Bank Transfer (Wire / ACH)</option>
                  <option value="STRIPE">Stripe / Online</option>
                  <option value="CHECK">Check</option>
                  <option value="CREDIT_CARD">Credit Card</option>
                  <option value="CASH">Cash</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Transaction Reference Number</label>
                <input
                  type="text"
                  placeholder="e.g. TXN-892147"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-300 text-[11px]">
                Recording this payment will automatically update the invoice balance, reconcile cashflow inflows, and write an immutable audit log entry.
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl transition"
                >
                  Confirm & Log Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button 
              onClick={() => setShowCreateModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-bold text-white mb-4">Create New Customer Invoice</h3>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Invoice Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. INV-2024-1099"
                    value={newInvoice.invoice_number}
                    onChange={(e) => setNewInvoice(prev => ({ ...prev, invoice_number: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Normalized Customer</label>
                  <select
                    value={newInvoice.party_id}
                    onChange={(e) => setNewInvoice(prev => ({ ...prev, party_id: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  >
                    {parties.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.entity_type})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={newInvoice.issue_date}
                    onChange={(e) => setNewInvoice(prev => ({ ...prev, issue_date: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newInvoice.due_date}
                    onChange={(e) => setNewInvoice(prev => ({ ...prev, due_date: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Total Amount ($ USD)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="e.g. 4500.00"
                  value={newInvoice.total_amount}
                  onChange={(e) => setNewInvoice(prev => ({ ...prev, total_amount: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Description & Notes</label>
                <textarea
                  rows={2}
                  placeholder="Scope of work, purchase order references..."
                  value={newInvoice.notes}
                  onChange={(e) => setNewInvoice(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl transition"
                >
                  Create & Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
