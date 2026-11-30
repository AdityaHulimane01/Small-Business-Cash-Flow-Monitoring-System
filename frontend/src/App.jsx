import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import InvoicesView from './components/InvoicesView';
import BillsView from './components/BillsView';
import NormalizationView from './components/NormalizationView';
import AuditTrailView from './components/AuditTrailView';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedAuditInvoiceId, setSelectedAuditInvoiceId] = useState(null);

  const handleSelectAuditInvoice = (invoiceId) => {
    setSelectedAuditInvoiceId(invoiceId);
    setActiveTab('audit');
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100 flex flex-col">
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <Dashboard onNavigate={setActiveTab} />
        )}

        {activeTab === 'invoices' && (
          <InvoicesView onSelectAuditInvoice={handleSelectAuditInvoice} />
        )}

        {activeTab === 'bills' && (
          <BillsView />
        )}

        {activeTab === 'normalization' && (
          <NormalizationView />
        )}

        {activeTab === 'audit' && (
          <AuditTrailView 
            selectedInvoiceId={selectedAuditInvoiceId} 
            onClearSelectedInvoice={() => setSelectedAuditInvoiceId(null)} 
          />
        )}
      </main>

      <footer className="border-t border-slate-800/80 bg-slate-900/40 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-slate-400">Data Engineering & Visualization</span> • Small Business Cash-Flow System
          </div>
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>PostgreSQL 17 on Supabase</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
