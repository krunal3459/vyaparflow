import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import {
  Truck,
  Phone,
  MapPin,
  Clock,
  CircleDot,
  CheckCircle,
  XCircle,
  Coins,
  Search,
  Filter
} from 'lucide-react';

const Deliveries = () => {
  const { token, API_URL } = useAuth();

  const [deliveries, setDeliveries] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchDeliveries = async () => {
    try {
      setLoading(true);
      const url = new URL(`${API_URL}/deliveries`);
      if (statusFilter) url.searchParams.append('status', statusFilter);
      
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setDeliveries(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDeliveries();
    }
  }, [token, statusFilter]);

  const handleUpdateStatus = async (deliveryId, status) => {
    try {
      const res = await fetch(`${API_URL}/deliveries/${deliveryId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchDeliveries();
      } else {
        alert("Failed to update status.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCollectCash = async (deliveryId) => {
    try {
      const res = await fetch(`${API_URL}/deliveries/${deliveryId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ cash_collection_status: 'collected' })
      });
      if (res.ok) {
        fetchDeliveries();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredDeliveries = deliveries.filter(d =>
    d.customer_name.toLowerCase().includes(search.toLowerCase()) ||
    d.invoice_number.toLowerCase().includes(search.toLowerCase())
  );

  const activeDeliveries = deliveries.filter(d => ['pending', 'packed', 'out_for_delivery'].includes(d.status));
  const completedDeliveries = deliveries.filter(d => ['delivered', 'cancelled'].includes(d.status));

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
      </div>
    );
  }

  const getStatusColor = (st) => {
    switch (st) {
      case 'pending': return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'packed': return 'bg-purple-50 text-purple-700 border-purple-100';
      case 'out_for_delivery': return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'delivered': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'cancelled': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-slate-50 text-slate-500';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Delivery Tracking</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Monitor dispatcher agents, estimated arrival times, and COD cash collections</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by customer name or invoice number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
          />
        </div>

        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="pl-3 pr-8 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 font-semibold text-slate-700 appearance-none cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="packed">Packed</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Filter className="absolute right-2.5 top-3.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Active dispatch cards grid */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Dispatches ({activeDeliveries.length})</h3>
        
        {activeDeliveries.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeDeliveries.map((del) => (
              <div key={del.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
                
                <div className="space-y-3">
                  {/* Card Header */}
                  <div className="flex justify-between items-start">
                    <div>
                      <Link to={`/invoices/${del.invoice_id}`} className="text-xs font-black text-primary-700 hover:underline">
                        Invoice #{del.invoice_number}
                      </Link>
                      <h4 className="text-sm font-extrabold text-slate-800 pt-0.5">{del.customer_name}</h4>
                    </div>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border uppercase ${getStatusColor(del.status)}`}>
                      {(del.status || 'pending').replace(/_/g, ' ')}
                    </span>
                  </div>

                  {/* Customer metrics */}
                  <div className="space-y-1 text-xs text-slate-500 font-semibold">
                    <p className="flex items-center space-x-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>{del.customer_phone || 'N/A'}</span>
                    </p>
                    <p className="flex items-start space-x-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{del.customer_address || 'Walk-in'}</span>
                    </p>
                    <p className="flex items-center space-x-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>Est: {del.estimated_delivery_time || 'N/A'}</span>
                    </p>
                  </div>

                  {/* Cash collection alert banner */}
                  {del.cash_collection_status !== 'n/a' && (
                    <div className="flex items-center justify-between p-2.5 bg-amber-50 rounded-xl border border-amber-100/50 text-[11px] font-bold text-amber-800">
                      <span className="flex items-center space-x-1">
                        <Coins className="h-3.5 w-3.5 text-amber-600" />
                        <span>COD Cash: ₹{del.grand_total.toFixed(2)} ({(del.cash_collection_status || 'n/a').toUpperCase()})</span>
                      </span>
                      {del.cash_collection_status === 'pending' && (
                        <button
                          onClick={() => handleCollectCash(del.id)}
                          className="bg-white hover:bg-amber-100/50 text-amber-700 px-2 py-1 border border-amber-200 rounded-lg font-bold transition-all text-[10px]"
                        >
                          Mark Collected
                        </button>
                      )}
                    </div>
                  )}

                  {del.notes && (
                    <p className="text-[11px] font-semibold text-slate-400 italic">"{del.notes}"</p>
                  )}
                </div>

                {/* Status controllers */}
                <div className="flex space-x-1.5 pt-3 border-t border-slate-50">
                  {del.status === 'pending' && (
                    <button
                      onClick={() => handleUpdateStatus(del.id, 'packed')}
                      className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold transition-all"
                    >
                      Mark Packed
                    </button>
                  )}
                  {['pending', 'packed'].includes(del.status) && (
                    <button
                      onClick={() => handleUpdateStatus(del.id, 'out_for_delivery')}
                      className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition-all"
                    >
                      Out for Delivery
                    </button>
                  )}
                  {del.status === 'out_for_delivery' && (
                    <button
                      onClick={() => handleUpdateStatus(del.id, 'delivered')}
                      className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition-all"
                    >
                      Confirm Delivered
                    </button>
                  )}
                  <button
                    onClick={() => handleUpdateStatus(del.id, 'cancelled')}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-100 transition-all"
                    title="Cancel Delivery"
                  >
                    <XCircle className="h-4 w-4" />
                  </button>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs font-bold text-slate-400 py-8 text-center bg-white rounded-2xl border border-slate-100">
            No active dispatches. Set up delivery flags on invoice creation to assign orders!
          </p>
        )}
      </div>

      {/* Completed dispatches */}
      <div className="space-y-4 pt-2">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Completed Orders ({completedDeliveries.length})</h3>
        
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                  <th className="py-4 px-6">Invoice</th>
                  <th className="py-4 px-4">Customer</th>
                  <th className="py-4 px-4">Agent Name</th>
                  <th className="py-4 px-4">Status</th>
                  <th className="py-4 px-4">Order Value</th>
                  <th className="py-4 px-4">Completed Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-sm font-semibold text-slate-700">
                {completedDeliveries.length > 0 ? (
                  completedDeliveries.map((del) => (
                    <tr key={del.id}>
                      <td className="py-4 px-6">
                        <Link to={`/invoices/${del.invoice_id}`} className="font-extrabold text-primary-700 hover:underline">
                          #{del.invoice_number}
                        </Link>
                      </td>
                      <td className="py-4 px-4">{del.customer_name}</td>
                      <td className="py-4 px-4 text-xs font-bold text-slate-500">{del.delivery_person || 'Staff'}</td>
                      <td className="py-4 px-4">
                        <span className={`inline-block px-2.5 py-0.5 text-xs font-bold rounded-full uppercase border ${getStatusColor(del.status)}`}>
                          {del.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-bold text-slate-800">₹{del.grand_total.toFixed(2)}</td>
                      <td className="py-4 px-6 text-xs text-slate-400 font-medium">
                        {new Date(del.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-xs font-bold text-slate-400">
                      No finished delivery orders recorded yet.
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
};

export default Deliveries;
