import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  History,
  AlertTriangle,
  MessageSquare,
  Search,
  CheckCircle,
  ClipboardCopy,
  ExternalLink,
  Coins
} from 'lucide-react';

const Payments = () => {
  const { token, API_URL } = useAuth();

  const [activeTab, setActiveTab] = useState('pending'); // 'pending' or 'history'
  const [pendingPayments, setPendingPayments] = useState([]);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [search, setSearch] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pay logging modal states
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [payNotes, setPayNotes] = useState('');

  // WhatsApp Draft states
  const [showWaDraft, setShowWaDraft] = useState(false);
  const [waDraftText, setWaDraftText] = useState('');
  const [waLink, setWaLink] = useState('');
  const [copied, setCopied] = useState(false);

  const fetchPendingPayments = async () => {
    try {
      const res = await fetch(`${API_URL}/payments/pending`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPendingPayments(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPaymentHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/payments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPaymentHistory(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([fetchPendingPayments(), fetchPaymentHistory()]);
    setLoading(false);
  };

  useEffect(() => {
    if (token) {
      loadData();
    }
  }, [token]);

  const handleOpenPay = (inv) => {
    setSelectedInvoice(inv);
    setPayAmount(inv.pending_amount.toString());
    setPayNotes('');
    setShowPayModal(true);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payAmount || parseFloat(payAmount) <= 0 || !selectedInvoice) return;

    try {
      const res = await fetch(`${API_URL}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          invoice_id: selectedInvoice.id,
          amount: parseFloat(payAmount),
          payment_method: payMethod,
          notes: payNotes
        })
      });
      if (res.ok) {
        setShowPayModal(false);
        loadData();
      } else {
        const d = await res.json();
        alert(d.message || "Failed to record payment.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateWaDraft = async (invId) => {
    try {
      const res = await fetch(`${API_URL}/whatsapp/payment-reminder`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ invoice_id: invId })
      });
      if (res.ok) {
        const waData = await res.json();
        setWaDraftText(waData.message_draft);
        setWaLink(waData.link);
        setShowWaDraft(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(waDraftText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Filters
  const filteredPending = pendingPayments.filter(p =>
    p.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
    p.customer_name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredHistory = paymentHistory.filter(h =>
    h.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
    h.customer_name.toLowerCase().includes(search.toLowerCase())
  );

  const totalOutstanding = pendingPayments.reduce((sum, p) => sum + p.pending_amount, 0);

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Payments & Credit Logs</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Track outstanding customer balances, generate copyable WhatsApp templates, and register payments</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 space-x-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`pb-3 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'pending'
              ? 'border-primary-600 text-primary-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4" />
            <span>Pending Outstandings ({pendingPayments.length})</span>
          </div>
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`pb-3 text-sm font-bold border-b-2 transition-all ${
            activeTab === 'history'
              ? 'border-primary-600 text-primary-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <div className="flex items-center space-x-2">
            <History className="h-4 w-4" />
            <span>Receipts Log ({paymentHistory.length})</span>
          </div>
        </button>
      </div>

      {/* Top Banner (Outstanding metrics) */}
      {activeTab === 'pending' && (
        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 flex items-center justify-between text-rose-800">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider">Total Active Credit Balances</span>
            <p className="text-xl font-black">₹{totalOutstanding.toFixed(2)}</p>
          </div>
          <div className="p-3 bg-rose-100 rounded-xl text-rose-800 border border-rose-200">
            <Coins className="h-6 w-6" />
          </div>
        </div>
      )}

      {/* Search Filter bar */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-sm">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by invoice number or customer name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
          />
        </div>
      </div>

      {/* WhatsApp Draft Preview Box */}
      {showWaDraft && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 shadow-sm space-y-3 animate-fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center space-x-2">
              <MessageSquare className="h-4 w-4" />
              <span>WhatsApp Reminder message draft</span>
            </h3>
            <button onClick={() => setShowWaDraft(false)} className="text-xs font-bold text-slate-400 hover:text-slate-600">Close</button>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-emerald-100/50 text-xs font-semibold text-slate-700 font-mono leading-relaxed select-all">
            {waDraftText}
          </div>
          <div className="flex space-x-2">
            <button
              onClick={copyToClipboard}
              className="flex items-center space-x-1.5 bg-white border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-50 transition-all"
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              <span>{copied ? "Copied!" : "Copy Text"}</span>
            </button>
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="flex items-center space-x-1.5 bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open in WhatsApp Web</span>
            </a>
          </div>
        </div>
      )}

      {/* Main Lists Tables */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        {activeTab === 'pending' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                  <th className="py-4 px-6">Invoice ID</th>
                  <th className="py-4 px-4">Customer</th>
                  <th className="py-4 px-4">Grand Total</th>
                  <th className="py-4 px-4">Paid So Far</th>
                  <th className="py-4 px-4">Credit Due</th>
                  <th className="py-4 px-4">Issued Date</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-semibold text-slate-700">
                {filteredPending.length > 0 ? (
                  filteredPending.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50/50 transition-all">
                      <td className="py-4 px-6">
                        <Link to={`/invoices/${inv.id}`} className="font-extrabold text-primary-700 hover:underline">
                          {inv.invoice_number}
                        </Link>
                      </td>
                      <td className="py-4 px-4">{inv.customer_name}</td>
                      <td className="py-4 px-4 text-slate-900">₹{inv.grand_total.toFixed(2)}</td>
                      <td className="py-4 px-4 text-emerald-600">₹{inv.paid_amount.toFixed(2)}</td>
                      <td className="py-4 px-4 text-rose-600 font-extrabold">₹{inv.pending_amount.toFixed(2)}</td>
                      <td className="py-4 px-4 text-xs text-slate-400 font-medium">
                        {new Date(inv.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </td>
                      <td className="py-4 px-6 text-right space-x-1">
                        <button
                          onClick={() => handleGenerateWaDraft(inv.id)}
                          className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-100 rounded-lg text-xs font-bold transition-all inline-flex items-center space-x-1"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>Remind</span>
                        </button>
                        <button
                          onClick={() => handleOpenPay(inv)}
                          className="px-2.5 py-1.5 bg-primary-600 text-white hover:bg-primary-700 rounded-lg text-xs font-bold shadow-sm transition-all inline-flex items-center space-x-1"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          <span>Pay</span>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-xs font-bold text-slate-400 bg-slate-50/20">
                      No pending customer outstanding balances logged. All invoices cleared!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                  <th className="py-4 px-6">Receipt ID</th>
                  <th className="py-4 px-4">Invoice ID</th>
                  <th className="py-4 px-4">Customer Name</th>
                  <th className="py-4 px-4">Amount Cleared</th>
                  <th className="py-4 px-4">Receipt Mode</th>
                  <th className="py-4 px-4">Notes / Remarks</th>
                  <th className="py-4 px-6">Receipt Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-semibold text-slate-700">
                {filteredHistory.length > 0 ? (
                  filteredHistory.map((hist) => (
                    <tr key={hist.id} className="hover:bg-slate-50/50 transition-all">
                      <td className="py-4 px-6 font-mono text-xs text-slate-400">#R-{hist.id}</td>
                      <td className="py-4 px-4">
                        <Link to={`/invoices/${hist.invoice_id}`} className="font-bold text-primary-600 hover:underline">
                          {hist.invoice_number}
                        </Link>
                      </td>
                      <td className="py-4 px-4">{hist.customer_name}</td>
                      <td className="py-4 px-4 font-black text-emerald-600">₹{hist.amount.toFixed(2)}</td>
                      <td className="py-4 px-4 text-xs font-bold text-slate-500 uppercase">{hist.payment_method}</td>
                      <td className="py-4 px-4 text-xs text-slate-400 italic max-w-xs truncate">
                        {hist.notes ? `"${hist.notes}"` : 'N/A'}
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-400 font-medium">
                        {new Date(hist.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="py-12 text-center text-xs font-bold text-slate-400 bg-slate-50/20">
                      No payments received yet. Mark pending balances paid to record receipts.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Dialog */}
      {showPayModal && selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-extrabold text-slate-800 flex items-center space-x-2">
              <CreditCard className="h-5 w-5 text-primary-600" />
              <span>Record Payment</span>
            </h3>
            
            <p className="text-xs text-slate-500 font-medium">
              Invoice: <b>{selectedInvoice.invoice_number}</b> ({selectedInvoice.customer_name})
            </p>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Payment Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                max={selectedInvoice.pending_amount}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder={`Max: ₹${selectedInvoice.pending_amount.toFixed(2)}`}
                className="w-full p-2.5 border border-slate-200 rounded-xl text-sm font-bold text-slate-800"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Payment Method</label>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white"
              >
                <option value="cash">Cash</option>
                <option value="online">Online (UPI / GPay)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Transaction Notes</label>
              <input
                type="text"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="e.g. UPI Ref: 2901389028"
                className="w-full p-2 border border-slate-200 rounded-xl text-xs font-semibold"
              />
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPayModal(false)}
                className="flex-1 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-primary-600 text-white rounded-xl text-xs font-bold hover:bg-primary-700 shadow-md"
              >
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};

export default Payments;
