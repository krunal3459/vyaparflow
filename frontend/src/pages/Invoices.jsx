import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Search, Plus, Eye, Download, CreditCard, Filter } from 'lucide-react';

const Invoices = () => {
  const { token, API_URL } = useAuth();
  
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/invoices`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setInvoices(data);
        } else {
          throw new Error('Failed to load invoices');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    if (token) {
      fetchInvoices();
    }
  }, [token]);

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
                          inv.customer_name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === '' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Sales Invoices</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Record transactions, generate GST bills, and download PDFs</p>
        </div>
        <Link
          to="/invoices/create"
          className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-primary-200 active:scale-95 transition-all"
        >
          <Plus className="h-4 w-4" />
          <span>New Invoice</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by invoice number or customer name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
          />
        </div>

        {/* Status filters */}
        <div className="flex items-center space-x-2">
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-3 pr-8 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 font-semibold text-slate-700 appearance-none cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="unpaid">Unpaid</option>
            </select>
            <Filter className="absolute right-2.5 top-3.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>
        </div>

      </div>

      {/* Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                <th className="py-4 px-6">Invoice ID</th>
                <th className="py-4 px-4">Customer Name</th>
                <th className="py-4 px-4">Grand Total</th>
                <th className="py-4 px-4">Tax (GST)</th>
                <th className="py-4 px-4">Paid / Pending Balance</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4">Date</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm font-semibold text-slate-700">
              {filteredInvoices.length > 0 ? (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/50 transition-all">
                    <td className="py-4 px-6">
                      <Link to={`/invoices/${inv.id}`} className="font-extrabold text-primary-700 hover:underline">
                        {inv.invoice_number}
                      </Link>
                    </td>
                    <td className="py-4 px-4 font-bold text-slate-800">{inv.customer_name}</td>
                    <td className="py-4 px-4 font-black text-slate-900">₹{inv.grand_total.toFixed(2)}</td>
                    <td className="py-4 px-4 text-xs font-semibold text-slate-400">₹{inv.tax_amount.toFixed(2)}</td>
                    <td className="py-4 px-4">
                      <div className="text-xs">
                        <span className="text-emerald-600 font-bold">Paid: ₹{inv.paid_amount.toFixed(2)}</span>
                        <br />
                        <span className={`${inv.pending_amount > 0 ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                          Due: ₹{inv.pending_amount.toFixed(2)}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-block px-2.5 py-0.5 text-xs font-bold rounded-full uppercase ${
                        inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                        inv.status === 'partially_paid' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                        'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>
                        {inv.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-400 font-medium">
                      {new Date(inv.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-4 px-6 text-right space-x-1">
                      <Link
                        to={`/invoices/${inv.id}`}
                        className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-all inline-block border border-transparent hover:border-primary-100"
                        title="View details"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <a
                        href={`${API_URL}/invoices/${inv.id}/pdf?token=${encodeURIComponent(token)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 text-slate-500 hover:bg-slate-50 rounded-lg transition-all inline-block border border-transparent hover:border-slate-100"
                        title="Download PDF Invoice"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-xs font-bold text-slate-400 bg-slate-50/20">
                    No invoices generated yet or matching status filters. Click "New Invoice" to check out items.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Invoices;
