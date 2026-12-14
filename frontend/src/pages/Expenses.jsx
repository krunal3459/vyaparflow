import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Search, Plus, Trash2, Edit, Calendar, Sliders, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const Expenses = () => {
  const { token, API_URL } = useAuth();

  const [expenses, setExpenses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form states
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('other');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Delete states
  const [deleteId, setDeleteId] = useState(null);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/expenses`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setExpenses(data);
      } else {
        throw new Error('Failed to load expenses');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchExpenses();
    }
  }, [token]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditId(null);
    setAmount('');
    setCategory('other');
    setDescription('');
    setDate(new Date().toISOString().split('T')[0]);
    setShowModal(true);
  };

  const handleOpenEdit = (exp) => {
    setIsEditMode(true);
    setEditId(exp.id);
    setAmount(exp.amount.toString());
    setCategory(exp.category);
    setDescription(exp.description || '');
    setDate(exp.date);
    setShowModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0 || !category) return;

    const payload = {
      amount: parseFloat(amount),
      category,
      description,
      date
    };
    const method = isEditMode ? 'PUT' : 'POST';
    const url = isEditMode ? `${API_URL}/expenses/${editId}` : `${API_URL}/expenses`;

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
        fetchExpenses();
      } else {
        alert("Failed to save expense log.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`${API_URL}/expenses/${deleteId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setExpenses(expenses.filter(e => e.id !== deleteId));
        setDeleteId(null);
      } else {
        alert("Failed to delete expense.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredExpenses = expenses.filter(e =>
    e.category.toLowerCase().includes(search.toLowerCase()) ||
    (e.description && e.description.toLowerCase().includes(search.toLowerCase()))
  );

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  // Group expenses for Pie Chart
  const categoryGrouped = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {});

  const chartData = Object.keys(categoryGrouped).map(cat => ({
    name: cat.replace('_', ' ').toUpperCase(),
    value: categoryGrouped[cat]
  }));

  const COLORS = ['#8b5cf6', '#ec4899', '#3b82f6', '#f59e0b', '#10b981', '#6366f1', '#64748b'];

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
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Expense Tracker</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Log overhead costs, salaries, rent, electricity, and supplier payments</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-primary-200 active:scale-95 transition-all"
        >
          <Plus className="h-4 w-4" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Analytics widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* KPI and search */}
        <div className="space-y-4 lg:col-span-1">
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total logged overheads</span>
            <p className="text-2xl font-black text-slate-800">₹{totalExpenses.toFixed(2)}</p>
            <p className="text-xs text-slate-400 font-semibold">Accumulated operational cost records</p>
          </div>

          {/* Search bar */}
          <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search categories or descriptions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold"
              />
            </div>
          </div>
        </div>

        {/* Category Breakdown Pie Chart */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm lg:col-span-2 space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Expense Share by Category</h3>
          <div className="h-48">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`₹${value.toFixed(2)}`, 'Amount']} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400 font-bold text-center pt-16">No expenses logged to chart.</p>
            )}
          </div>
        </div>

      </div>

      {/* Expenses List Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                <th className="py-4 px-6">Expense Category</th>
                <th className="py-4 px-4">Description</th>
                <th className="py-4 px-4">Amount</th>
                <th className="py-4 px-4">Date</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm font-semibold text-slate-700">
              {filteredExpenses.length > 0 ? (
                filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/50 transition-all">
                    <td className="py-4 px-6">
                      <span className="inline-block px-2 py-0.5 text-xs font-bold text-slate-600 bg-slate-100 rounded border uppercase">
                        {exp.category.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs font-semibold text-slate-500 max-w-sm truncate">{exp.description || 'N/A'}</td>
                    <td className="py-4 px-4 font-black text-rose-600">₹{exp.amount.toFixed(2)}</td>
                    <td className="py-4 px-4 text-xs text-slate-400 font-medium flex items-center space-x-1 mt-2.5">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{new Date(exp.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </td>
                    <td className="py-4 px-6 text-right space-x-1">
                      <button
                        onClick={() => handleOpenEdit(exp)}
                        className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-all inline-block border border-transparent hover:border-primary-100"
                        title="Edit log"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteId(exp.id)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-all inline-block border border-transparent hover:border-rose-100"
                        title="Delete log"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-xs font-bold text-slate-400 bg-slate-50/20">
                    No expense records matching searches. Click "Add Expense" to start!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Expense Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <form onSubmit={handleFormSubmit} className="bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-extrabold text-slate-800">
              {isEditMode ? "Modify Expense Record" : "Log Shop Expense"}
            </h3>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Expense Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="₹ Amount"
                className="w-full p-2.5 border border-slate-200 rounded-xl text-sm font-bold text-slate-800"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Expense Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 bg-white"
                required
              >
                <option value="rent">Rent</option>
                <option value="electricity">Electricity</option>
                <option value="salary">Salary</option>
                <option value="transport">Transport</option>
                <option value="supplier_payment">Supplier Payment</option>
                <option value="maintenance">Maintenance</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Expense Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Paid light bill for Vashi shop"
                className="w-full p-2 border border-slate-200 rounded-xl text-xs font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">Transaction Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-white"
                required
              />
            </div>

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
                Save Log
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="text-lg font-extrabold text-slate-800">Delete Expense Log?</h3>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              Are you sure you want to delete this expense record? This will adjust your overall net profit calculation reports.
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

export default Expenses;
