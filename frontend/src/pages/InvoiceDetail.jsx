import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  Download,
  Printer,
  MessageSquare,
  CreditCard,
  Truck,
  CheckCircle2,
  Calendar,
  Phone,
  MapPin,
  ClipboardCopy,
  ExternalLink
} from 'lucide-react';

const InvoiceDetail = () => {
  const { token, API_URL } = useAuth();
  const { id } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Payments logging state
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [payNotes, setPayNotes] = useState('');

  // WhatsApp Draft state
  const [showWaDraft, setShowWaDraft] = useState(false);
  const [waDraftText, setWaDraftText] = useState('');
  const [waLink, setWaLink] = useState('');
  const [copied, setCopied] = useState(false);

  const fetchInvoiceDetails = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/invoices/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const detailData = await res.json();
        setData(detailData);
      } else {
        throw new Error('Failed to load invoice details.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id && token) {
      fetchInvoiceDetails();
    }
  }, [id, token]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!payAmount || parseFloat(payAmount) <= 0) return;

    try {
      const res = await fetch(`${API_URL}/payments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          invoice_id: parseInt(id),
          amount: parseFloat(payAmount),
          payment_method: payMethod,
          notes: payNotes
        })
      });
      if (res.ok) {
        setShowPayModal(false);
        setPayAmount('');
        setPayNotes('');
        // Reload details
        fetchInvoiceDetails();
      } else {
        const d = await res.json();
        alert(d.message || "Failed to record payment.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateDeliveryStatus = async (status) => {
    if (!data.delivery) return;
    try {
      const res = await fetch(`${API_URL}/deliveries/${data.delivery.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchInvoiceDetails();
      } else {
        alert("Failed to update delivery status.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateWaDraft = async () => {
    try {
      const res = await fetch(`${API_URL}/whatsapp/payment-reminder`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ invoice_id: parseInt(id) })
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

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl text-rose-700">
        Error loading invoice: {error}
      </div>
    );
  }

  const { invoice, customer, items, delivery } = data;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Printable CSS overrides */}
      <style>{`
        @media print {
          aside, nav, header, button, .no-print, a {
            display: none !important;
          }
          main {
            padding: 0 !important;
          }
          .printable-card {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
        }
      `}</style>

      {/* Header bar (no-print) */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 no-print">
        <div className="flex items-center space-x-3">
          <Link to="/invoices" className="p-2 hover:bg-slate-100 rounded-xl text-slate-600 transition-all">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-xl font-black text-slate-800 tracking-tight">Invoice Details</h1>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Review, print, or record outstanding balances</p>
          </div>
        </div>
        
        {/* Invoice Action Toggles */}
        <div className="flex flex-wrap gap-2">
          {invoice.pending_amount > 0 && (
            <button
              onClick={() => handleGenerateWaDraft()}
              className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-md shadow-emerald-100 transition-all"
            >
              <MessageSquare className="h-4 w-4" />
              <span>WhatsApp Reminder</span>
            </button>
          )}
          {invoice.pending_amount > 0 && (
            <button
              onClick={() => setShowPayModal(true)}
              className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-md shadow-primary-200 transition-all"
            >
              <CreditCard className="h-4 w-4" />
              <span>Record Payment</span>
            </button>
          )}
          <button
            onClick={handlePrint}
            className="flex items-center space-x-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-all"
          >
            <Printer className="h-4 w-4" />
            <span>Print</span>
          </button>
          <a
            href={`${API_URL}/invoices/${invoice.id}/pdf?token=${encodeURIComponent(token)}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center space-x-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-all"
          >
            <Download className="h-4 w-4" />
            <span>PDF Invoice</span>
          </a>
        </div>
      </div>

      {/* Main Card (Printable) */}
      <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm space-y-8 printable-card">
        
        {/* Invoice Header */}
        <div className="flex justify-between items-start">
          <div className="space-y-1.5">
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Bharat Grocery Store</h2>
            <p className="text-xs font-semibold text-slate-400 max-w-sm leading-relaxed">
              Shop No 4, Sector 15, Vashi, Navi Mumbai, Maharashtra 400703
              <br />Phone: 9876543210 | GSTIN: 27AAAAA1111A1Z1
            </p>
          </div>
          <div className="text-right space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TAX INVOICE</span>
            <p className="text-lg font-black text-primary-700">{invoice.invoice_number}</p>
            <p className="text-xs font-semibold text-slate-400">
              Date: {new Date(invoice.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          </div>
        </div>

        {/* Customer / Payment info */}
        <div className="grid grid-cols-2 gap-6 bg-slate-50/50 p-4 rounded-xl border border-slate-100/50">
          <div className="space-y-1 text-xs">
            <span className="font-bold text-slate-400 uppercase tracking-wider">Bill To:</span>
            {customer ? (
              <>
                <p className="text-sm font-extrabold text-slate-800">{customer.name}</p>
                <p className="text-slate-500 flex items-center space-x-1.5 pt-0.5">
                  <Phone className="h-3 w-3" />
                  <span>{customer.phone || 'N/A'}</span>
                </p>
                <p className="text-slate-500 flex items-start space-x-1.5 pt-0.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{customer.address || 'N/A'}</span>
                </p>
              </>
            ) : (
              <p className="text-sm font-extrabold text-slate-800">Walk-in Customer (Guest)</p>
            )}
          </div>

          <div className="space-y-1 text-xs text-right">
            <span className="font-bold text-slate-400 uppercase tracking-wider">Payment Details:</span>
            <p className="text-slate-700">Method: <b>{invoice.payment_method.toUpperCase()}</b></p>
            <p className="text-slate-700">Status: <b className="uppercase">{invoice.status.replace('_', ' ')}</b></p>
            <p className="text-slate-700">Outstanding: <b className="text-rose-600">₹{invoice.pending_amount.toFixed(2)}</b></p>
          </div>
        </div>

        {/* Product Items Table */}
        <div className="border border-slate-100 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                <th className="py-3 px-4">S.No.</th>
                <th className="py-3 px-4">Item Description</th>
                <th className="py-3 px-4">Rate (₹)</th>
                <th className="py-3 px-4">Qty</th>
                <th className="py-3 px-4">Tax (GST)</th>
                <th className="py-3 px-4 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-xs font-semibold text-slate-700">
              {items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-3.5 px-4 font-mono text-slate-400">{idx + 1}</td>
                  <td className="py-3.5 px-4 text-slate-900 font-extrabold">{item.product_name}</td>
                  <td className="py-3.5 px-4">₹{item.selling_price.toFixed(2)}</td>
                  <td className="py-3.5 px-4">{item.quantity}</td>
                  <td className="py-3.5 px-4 text-[10px] text-slate-400">₹{item.tax_amount.toFixed(2)}</td>
                  <td className="py-3.5 px-4 text-right font-black text-slate-900">₹{item.total_price.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Summary */}
        <div className="flex justify-end pt-4 border-t border-slate-100">
          <div className="w-80 space-y-2 text-xs font-semibold text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal (inclusive GST):</span>
              <span className="text-slate-900">₹{invoice.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Discount:</span>
              <span className="text-rose-600">- ₹{invoice.discount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>GST Included Amount:</span>
              <span>₹{invoice.tax_amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-100 pt-2">
              <span>Grand Total:</span>
              <span>₹{invoice.grand_total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-emerald-600 font-extrabold border-b border-slate-50 pb-2">
              <span>Paid Amount:</span>
              <span>₹{invoice.paid_amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-black text-rose-600">
              <span>Outstanding Due:</span>
              <span>₹{invoice.pending_amount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Delivery Details Block (if any) */}
        {delivery && (
          <div className="bg-primary-50/30 p-4 rounded-xl border border-primary-100/50 space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-bold text-primary-800 uppercase tracking-wider flex items-center space-x-2">
                <Truck className="h-4 w-4" />
                <span>Delivery Order Status</span>
              </h4>
              <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full ${
                delivery.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' :
                delivery.status === 'out_for_delivery' ? 'bg-blue-100 text-blue-800 animate-pulse' :
                'bg-slate-200 text-slate-700'
              }`}>
                {(delivery.status || 'pending').replace(/_/g, ' ')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-semibold text-slate-600">
              <p>Delivery Agent: <b>{delivery.delivery_person || 'Staff'}</b></p>
              <p>Est Time: <b>{delivery.estimated_delivery_time || 'N/A'}</b></p>
              <p>Cash Collection: <b>{(delivery.cash_collection_status || 'n/a').toUpperCase()}</b></p>
            </div>

            {/* Admin status controllers (no-print) */}
            <div className="flex space-x-2 pt-2 border-t border-dashed border-primary-100/50 no-print">
              <span className="text-[10px] font-bold text-slate-400 uppercase pt-1.5">Update Delivery:</span>
              {['packed', 'out_for_delivery', 'delivered'].map((st) => (
                <button
                  key={st}
                  onClick={() => handleUpdateDeliveryStatus(st)}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                    delivery.status === st
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  {st.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Record Payment Dialog (no-print) */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 no-print">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-extrabold text-slate-800 flex items-center space-x-2">
              <CreditCard className="h-5 w-5 text-primary-600" />
              <span>Record Customer Payment</span>
            </h3>
            
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Payment Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                max={invoice.pending_amount}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder={`Max: ₹${invoice.pending_amount.toFixed(2)}`}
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
                placeholder="e.g. Received UPI txn 238129038"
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
                className="flex-1 py-2 bg-primary-600 text-white rounded-xl text-xs font-bold hover:bg-primary-700 shadow-md shadow-primary-200"
              >
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* WhatsApp Draft Preview Box (no-print) */}
      {showWaDraft && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5 shadow-sm space-y-3 no-print animate-fade-in">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center space-x-2">
              <MessageSquare className="h-4 w-4" />
              <span>WhatsApp Payment Reminder Draft</span>
            </h3>
            <button
              onClick={() => setShowWaDraft(false)}
              className="text-xs font-bold text-slate-400 hover:text-slate-600"
            >
              Close
            </button>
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

    </div>
  );
};

export default InvoiceDetail;
