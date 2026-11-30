import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  DollarSign, 
  Trash2, 
  CheckCircle,
  X,
  Receipt
} from 'lucide-react';
import { api } from '../services/api';

export default function BillsView() {
  const [bills, setBills] = useState([]);
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);
  const [payAmount, setPayAmount] = useState('');

  // New Bill Form
  const [newBill, setNewBill] = useState({
    bill_number: '',
    party_id: '',
    issue_date: new Date().toISOString().split('T')[0],
    due_date: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
    total_amount: '',
    category: 'OPERATIONS',
    notes: ''
  });

  useEffect(() => {
    loadBills();
    loadParties();
  }, [categoryFilter, statusFilter]);

  const loadBills = async () => {
    try {
      setLoading(true);
      const data = await api.getBills({
        category: categoryFilter || undefined,
        status: statusFilter || undefined,
        search: searchTerm || undefined
      });
      setBills(data);
    } catch (err) {
      console.error('Failed to load bills:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadParties = async () => {
    try {
      const data = await api.getParties({ entity_type: 'VENDOR' });
      setParties(data);
      if (data.length > 0 && !newBill.party_id) {
        setNewBill(prev => ({ ...prev, party_id: data[0].id }));
      }
    } catch (err) {
      console.error('Failed to load vendor parties:', err);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    loadBills();
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.createBill({
        ...newBill,
        party_id: parseInt(newBill.party_id),
        total_amount: parseFloat(newBill.total_amount)
      });
      setShowCreateModal(false);
      setNewBill({
        bill_number: '',
        party_id: parties[0]?.id || '',
        issue_date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
        total_amount: '',
        category: 'OPERATIONS',
        notes: ''
      });
      loadBills();
    } catch (err) {
      alert('Error creating bill: ' + err.message);
    }
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!selectedBill) return;
    try {
      await api.recordBillPayment(selectedBill.id, {
        amount: parseFloat(payAmount),
        payment_method: 'BANK_TRANSFER',
        reference_no: `PAY-${Date.now().toString().slice(-6)}`,
        notes: 'Vendor payment settled via dashboard'
      });
      setShowPaymentModal(false);
      setSelectedBill(null);
      setPayAmount('');
      loadBills();
    } catch (err) {
      alert('Error recording bill payment: ' + err.message);
    }
  };

  const handleDelete = async (id, billNum) => {
    if (!window.confirm(`Are you sure you want to delete Bill #${billNum}?`)) return;
    try {
      await api.deleteBill(id);
      loadBills();
    } catch (err) {
      alert('Error deleting bill: ' + err.message);
    }
  };

  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Payables & Supplier Bills</h2>
          <p className="text-xs text-slate-400">Manage supplier liabilities, categorize expenditures, and track cash outflows</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl text-xs flex items-center space-x-2 transition shadow-lg shadow-rose-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add Supplier Bill</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-800/60 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="flex-1 flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by bill #, vendor name, notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>
          <button type="submit" className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold rounded-xl transition">
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-rose-500"
          >
            <option value="">All Categories</option>
            <option value="OPERATIONS">Operations</option>
            <option value="INVENTORY">Inventory</option>
            <option value="UTILITIES">Utilities</option>
            <option value="RENT">Rent</option>
            <option value="SERVICES">Services</option>
            <option value="SUPPLIES">Supplies</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-rose-500"
          >
            <option value="">All Statuses</option>
            <option value="OVERDUE">Overdue Only</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="PAID">Paid</option>
          </select>
        </div>
      </div>

      {/* Bills Table */}
      <div className="bg-slate-800/40 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/60 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Bill #</th>
                <th className="py-3.5 px-4 font-semibold">Normalized Vendor</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold">Issue Date</th>
                <th className="py-3.5 px-4 font-semibold">Due Date</th>
                <th className="py-3.5 px-4 font-semibold text-right">Total Amount</th>
                <th className="py-3.5 px-4 font-semibold text-right">Balance Due</th>
                <th className="py-3.5 px-4 font-semibold text-center">Status</th>
                <th className="py-3.5 px-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">Loading bills...</td>
                </tr>
              ) : bills.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">No bills match the criteria.</td>
                </tr>
              ) : (
                bills.map((b) => {
                  const balance = Number(b.total_amount) - Number(b.paid_amount);
                  return (
                    <tr key={b.id} className="hover:bg-slate-800/60 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-white">{b.bill_number}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-300">{b.vendor_name}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                          {b.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">{b.issue_date}</td>
                      <td className="py-3.5 px-4 text-slate-400">{b.due_date}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold">{formatCurrency(b.total_amount)}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-300">{formatCurrency(balance)}</td>
                      <td className="py-3.5 px-4 text-center">
                        {b.status === 'PAID' ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">PAID</span>
                        ) : b.status === 'OVERDUE' ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">OVERDUE</span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">{b.status}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          {balance > 0 && (
                            <button
                              onClick={() => {
                                setSelectedBill(b);
                                setPayAmount(balance.toFixed(2));
                                setShowPaymentModal(true);
                              }}
                              title="Pay Bill"
                              className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg transition"
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(b.id, b.bill_number)}
                            title="Delete Bill"
                            className="p-1.5 bg-slate-700/60 hover:bg-slate-700 text-slate-400 hover:text-rose-400 rounded-lg transition"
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

      {/* Settle Bill Modal */}
      {showPaymentModal && selectedBill && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setShowPaymentModal(false)} className="absolute right-4 top-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-bold text-white mb-2">Record Bill Outflow Payment</h3>
            <p className="text-xs text-slate-400 mb-4">Pay Bill #{selectedBill.bill_number} to {selectedBill.vendor_name}</p>

            <form onSubmit={handlePaySubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Disbursement Amount ($ USD)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-rose-500"
                />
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
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl transition"
                >
                  Confirm Outflow
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Bill Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button onClick={() => setShowCreateModal(false)} className="absolute right-4 top-4 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-bold text-white mb-4">Add New Supplier Bill</h3>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Bill Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BILL-2024-901"
                    value={newBill.bill_number}
                    onChange={(e) => setNewBill(prev => ({ ...prev, bill_number: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Supplier / Vendor</label>
                  <select
                    value={newBill.party_id}
                    onChange={(e) => setNewBill(prev => ({ ...prev, party_id: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-rose-500"
                  >
                    {parties.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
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
                    value={newBill.issue_date}
                    onChange={(e) => setNewBill(prev => ({ ...prev, issue_date: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={newBill.due_date}
                    onChange={(e) => setNewBill(prev => ({ ...prev, due_date: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Amount ($ USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 1250.00"
                    value={newBill.total_amount}
                    onChange={(e) => setNewBill(prev => ({ ...prev, total_amount: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Expense Category</label>
                  <select
                    value={newBill.category}
                    onChange={(e) => setNewBill(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-rose-500"
                  >
                    <option value="OPERATIONS">Operations</option>
                    <option value="INVENTORY">Inventory</option>
                    <option value="UTILITIES">Utilities</option>
                    <option value="RENT">Rent</option>
                    <option value="SERVICES">Services</option>
                    <option value="SUPPLIES">Supplies</option>
                  </select>
                </div>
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
                  className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-xl transition"
                >
                  Save Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
