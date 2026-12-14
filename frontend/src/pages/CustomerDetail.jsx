import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  User,
  Phone,
  MapPin,
  CreditCard,
  History,
  FileSpreadsheet,
  Calendar,
  DollarSign
} from 'lucide-react';

const CustomerDetail = () => {
  const { token, API_URL } = useAuth();
  const { id } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCustomerDetail = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/customers/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const detail = await res.json();
          setData(detail);
        } else {
          throw new Error('Failed to load customer profile details.');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    if (id && token) {
      fetchCustomerDetail();
    }
  }, [id, token]);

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
        Error loading customer detail: {error}
      </div>
    );
  }

  const { name, phone, address, total_purchases, pending_amount, category, last_purchase_date, invoices, payments } = data;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Back button */}
      <div className="flex items-center space-x-3">
        <Link to="/customers" className="p-2 hover:bg-slate-100 rounded-xl text-slate-600 transition-all">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">Customer Profile</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Purchase records, payment receipts, and balance sheets</p>
        </div>
      </div>

      {/* Customer profile card */}
      <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="p-4 bg-primary-50 text-primary-700 rounded-2xl border border-primary-100/50">
            <User className="h-8 w-8" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-black text-slate-800 leading-tight">{name}</h2>
              <span className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-full uppercase ${
                category === 'high_value' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                category === 'pending_payment' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                category === 'inactive' ? 'bg-slate-200 text-slate-600' :
                'bg-slate-50 text-slate-600 border border-slate-100'
              }`}>
                {(category || 'regular').replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs font-mono text-slate-400 flex items-center space-x-1">
              <Phone className="h-3.5 w-3.5" />
              <span>{phone || 'No phone number'}</span>
            </p>
            <p className="text-xs font-semibold text-slate-500 flex items-center space-x-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span>{address || 'No address logged'}</span>
            </p>
          </div>
        </div>

        <div className="flex space-x-6 text-xs text-right font-semibold text-slate-500 pr-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Sales Revenue</span>
            <p className="text-lg font-black text-slate-800">₹{(total_purchases || 0).toFixed(2)}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Balance Due</span>
            <p className="text-lg font-black text-rose-600">₹{(pending_amount || 0).toFixed(2)}</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Last Purchase Date</span>
            <p className="text-slate-800">{last_purchase_date ? new Date(last_purchase_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Never'}</p>
          </div>
        </div>
      </div>

      {/* Two Column Layout for Histories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Invoices List */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center space-x-2 border-b border-slate-50 pb-2">
            <FileSpreadsheet className="h-4 w-4 text-slate-400" />
            <span>Invoice Purchase Logs ({invoices.length})</span>
          </h3>

          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
            {invoices.length > 0 ? (
              invoices.map((inv) => (
                <div key={inv.id} className="p-3 border border-slate-50 rounded-xl hover:bg-slate-50/50 transition-all flex justify-between items-center text-xs">
                  <div className="space-y-1">
                    <Link to={`/invoices/${inv.id}`} className="font-bold text-primary-700 hover:underline">
                      {inv.invoice_number}
                    </Link>
                    <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-medium">
                      <Calendar className="h-3 w-3" />
                      <span>{new Date(inv.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="font-black text-slate-900">₹{inv.grand_total.toFixed(2)}</p>
                    <span className={`inline-block px-1.5 py-0.2 text-[9px] font-bold rounded uppercase ${
                      inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                      inv.status === 'partially_paid' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                      'bg-rose-50 text-rose-700 border border-rose-100'
                    }`}>
                      {inv.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs font-bold text-slate-400 text-center py-6">No purchases registered.</p>
            )}
          </div>
        </div>

        {/* Payments List */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider flex items-center space-x-2 border-b border-slate-50 pb-2">
            <History className="h-4 w-4 text-slate-400" />
            <span>Recorded Credit Receipts ({payments.length})</span>
          </h3>

          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
            {payments.length > 0 ? (
              payments.map((pay) => (
                <div key={pay.id} className="p-3 border border-slate-50 rounded-xl flex justify-between items-center text-xs">
                  <div className="space-y-1">
                    <p className="font-bold text-emerald-700">Receipt Recvd</p>
                    <p className="text-[10px] text-slate-400 font-medium">Mode: {pay.payment_method.toUpperCase()}</p>
                    {pay.notes && <p className="text-[10px] text-slate-400 italic">"{pay.notes}"</p>}
                  </div>
                  <div className="text-right space-y-1">
                    <p className="font-black text-slate-900">₹{pay.amount.toFixed(2)}</p>
                    <div className="flex items-center space-x-1 justify-end text-[10px] text-slate-400 font-medium">
                      <Calendar className="h-3 w-3" />
                      <span>{new Date(pay.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs font-bold text-slate-400 text-center py-6">No cash clearance receipts recorded.</p>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};

export default CustomerDetail;
