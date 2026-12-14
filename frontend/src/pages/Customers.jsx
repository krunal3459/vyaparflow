import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Search, Plus, Eye, Edit, Trash2, Phone, MapPin, AlertTriangle, Users, Check } from 'lucide-react';

const Customers = () => {
  const { token, API_URL } = useAuth();

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal form states
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [category, setCategory] = useState('regular');

  // Delete confirm state
  const [deleteId, setDeleteId] = useState(null);
  const [deleteName, setDeleteName] = useState('');

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/customers`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCustomers(data);
      } else {
        throw new Error('Failed to load customers');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCustomers();
    }
  }, [token]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditId(null);
    setName('');
    setPhone('');
    setAddress('');
    setCategory('regular');
    setShowModal(true);
  };

  const handleOpenEdit = (c) => {
    setIsEditMode(true);
    setEditId(c.id);
    setName(c.name);
    setPhone(c.phone || '');
    setAddress(c.address || '');
    setCategory(c.category || 'regular');
    setShowModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!name) return;

    const payload = { name, phone, address, category };
    const method = isEditMode ? 'PUT' : 'POST';
    const url = isEditMode ? `${API_URL}/customers/${editId}` : `${API_URL}/customers`;

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setShowModal(false);
        fetchCustomers();
      } else {
        alert("Failed to save customer details.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteClick = (id, name) => {
    setDeleteId(id);
    setDeleteName(name);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`${API_URL}/customers/${deleteId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setCustomers(customers.filter(c => c.id !== deleteId));
        setDeleteId(null);
      } else {
        alert("Failed to delete customer.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredCustomers = customers.filter(c => 
    (c.name || '').toLowerCase().includes(search.toLowerCase()) || 
    (c.phone && c.phone.includes(search))
  );

  // Summary statistics
  const totalOutstanding = customers.reduce((sum, c) => sum + (c.pending_amount || 0), 0);
  const activeCustomers = customers.filter(c => (c.category || 'regular') !== 'inactive').length;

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
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Customer Database</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Manage store customers, tracks purchase history, and credit dues</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-primary-200 active:scale-95 transition-all"
        >
          <Plus className="h-4 w-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Registered Customers</span>
            <p className="text-xl font-black text-slate-800">{customers.length} users</p>
          </div>
          <div className="p-2.5 bg-slate-50 text-slate-600 rounded-xl border border-slate-100">
            <Users className="h-5 w-5" />
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Credit Outstanding</span>
            <p className="text-xl font-black text-rose-600">₹{totalOutstanding.toFixed(2)}</p>
          </div>
          <div className={`p-2.5 rounded-xl border ${totalOutstanding > 0 ? 'bg-rose-50 text-rose-800 border-rose-100' : 'bg-slate-50 text-slate-500'}`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Customers</span>
            <p className="text-xl font-black text-emerald-600">{activeCustomers} users</p>
          </div>
          <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100/50">
            <Check className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-sm">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by customer name or phone number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all font-semibold"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                <th className="py-4 px-6">Customer Name</th>
                <th className="py-4 px-4">Phone</th>
                <th className="py-4 px-4">Address</th>
                <th className="py-4 px-4">Total Purchases</th>
                <th className="py-4 px-4">Credit Outstanding</th>
                <th className="py-4 px-4">Category</th>
                <th className="py-4 px-4">Last purchase</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm font-semibold text-slate-700">
              {filteredCustomers.length > 0 ? (
                filteredCustomers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-50/50 transition-all">
                    <td className="py-4 px-6">
                      <Link to={`/customers/${cust.id}`} className="font-extrabold text-primary-700 hover:underline">
                        {cust.name}
                      </Link>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-slate-500 flex items-center space-x-1">
                      <Phone className="h-3 w-3 text-slate-400" />
                      <span>{cust.phone || 'N/A'}</span>
                    </td>
                    <td className="py-4 px-4 text-xs font-semibold text-slate-400 max-w-xs truncate">{cust.address || 'N/A'}</td>
                    <td className="py-4 px-4 font-extrabold text-slate-800">₹{(cust.total_purchases || 0).toFixed(2)}</td>
                    <td className="py-4 px-4 font-black text-rose-600">₹{(cust.pending_amount || 0).toFixed(2)}</td>
                    <td className="py-4 px-4">
                      <span className={`inline-block px-2 py-0.5 text-xs font-bold rounded-full uppercase ${
                        cust.category === 'high_value' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                        cust.category === 'pending_payment' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                        cust.category === 'inactive' ? 'bg-slate-200 text-slate-600' :
                        'bg-slate-50 text-slate-600 border border-slate-100'
                      }`}>
                        {(cust.category || 'regular').replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-400 font-medium">
                      {cust.last_purchase_date ? new Date(cust.last_purchase_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never'}
                    </td>
                    <td className="py-4 px-6 text-right space-x-1">
                      <Link
                        to={`/customers/${cust.id}`}
                        className="p-2 text-slate-500 hover:bg-slate-50 rounded-lg transition-all inline-block border border-transparent hover:border-slate-100"
                        title="View history logs"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => handleOpenEdit(cust)}
                        className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-all inline-block border border-transparent hover:border-primary-100"
                        title="Edit profile"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(cust.id, cust.name)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-all inline-block border border-transparent hover:border-rose-100"
                        title="Delete customer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-xs font-bold text-slate-400 bg-slate-50/20">
                    No customers found. Click "Add Customer" to create credit logs.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Customer Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
          <form onSubmit={handleFormSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 w-full max-w-md space-y-4">
            <h3 className="text-lg font-extrabold text-slate-800 flex items-center space-x-2">
              <Users className="h-5 w-5 text-primary-600" />
              <span>{isEditMode ? "Modify Customer Profile" : "Register New Customer"}</span>
            </h3>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Customer Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rajesh Kumar"
                className="w-full p-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 98200XXXXX"
                className="w-full p-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Store Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. Flat A-202, Shiv Complex, Sector 12"
                className="w-full p-2.5 border border-slate-200 rounded-xl text-sm font-semibold"
              />
            </div>

            {isEditMode && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Category Status</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white"
                >
                  <option value="regular">Regular</option>
                  <option value="high_value">High Value</option>
                  <option value="inactive">Inactive</option>
                  <option value="pending_payment">Pending Payment</option>
                </select>
              </div>
            )}

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex-1 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-primary-600 text-white rounded-xl text-xs font-bold hover:bg-primary-700 shadow-md shadow-primary-200"
              >
                Save Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-extrabold text-slate-800">Delete Customer?</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              Are you sure you want to delete customer <b>"{deleteName}"</b>? This will unlink their invoices and remove payment history.
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 shadow-md shadow-rose-200"
              >
                Delete permanently
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Customers;
