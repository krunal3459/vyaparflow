import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  BarChart3,
  Calendar,
  Download,
  TrendingUp,
  CircleDollarSign,
  TrendingDown,
  Scale,
  DollarSign,
  Package,
  Layers,
  Coins
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell } from 'recharts';

const Reports = () => {
  const { token, API_URL } = useAuth();

  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]); // Start of month
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [activeRange, setActiveRange] = useState('month'); // 'today', 'week', 'month', 'custom'

  const [plData, setPlData] = useState(null);
  const [dailyData, setDailyData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReportsData = async () => {
    try {
      setLoading(true);
      const plUrl = new URL(`${API_URL}/reports/profit-loss`);
      plUrl.searchParams.append('start_date', startDate);
      plUrl.searchParams.append('end_date', endDate);

      const dailyUrl = new URL(`${API_URL}/reports/daily`);
      dailyUrl.searchParams.append('date', endDate); // latest date

      const [plRes, dailyRes] = await Promise.all([
        fetch(plUrl, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(dailyUrl, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (plRes.ok && dailyRes.ok) {
        setPlData(await plRes.json());
        setDailyData(await dailyRes.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchReportsData();
    }
  }, [token, startDate, endDate]);

  const handleRangeChange = (range) => {
    setActiveRange(range);
    const today = new Date();
    let start = '';
    const end = today.toISOString().split('T')[0];

    if (range === 'today') {
      start = end;
    } else if (range === 'week') {
      const prevWeek = new Date(today.setDate(today.getDate() - 7));
      start = prevWeek.toISOString().split('T')[0];
    } else if (range === 'month') {
      start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    } else {
      return; // custom handles custom date picker values
    }

    setStartDate(start);
    setEndDate(new Date().toISOString().split('T')[0]); // reset end to today
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
      </div>
    );
  }

  // Formatting Recharts expense breakdown data
  const chartData = plData && plData.expense_breakdown
    ? Object.keys(plData.expense_breakdown).map(cat => ({
        category: (cat || '').replace('_', ' ').toUpperCase(),
        amount: plData.expense_breakdown[cat] || 0
      }))
    : [];

  const COLORS = ['#8b5cf6', '#ec4899', '#3b82f6', '#f59e0b', '#10b981', '#6366f1'];

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Reports & Analytics</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Generate financial sheets, margins analysis, and export documents</p>
        </div>

        {/* Exports buttons */}
        <div className="flex space-x-2">
          <a
            href={`${API_URL}/reports/export/csv?token=${encodeURIComponent(token)}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center space-x-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm"
          >
            <Download className="h-4 w-4" />
            <span>Valuation CSV</span>
          </a>
          <a
            href={`${API_URL}/reports/export/pdf?token=${encodeURIComponent(token)}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-md shadow-primary-200"
          >
            <Download className="h-4 w-4" />
            <span>Download PDF Report</span>
          </a>
        </div>
      </div>

      {/* Date Range selectors */}
      <div className="bg-white p-4 border border-slate-100 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Toggle Range buttons */}
        <div className="flex border border-slate-200 rounded-xl p-0.5 bg-slate-50/50">
          {[
            { id: 'today', label: 'Today' },
            { id: 'week', label: 'This Week' },
            { id: 'month', label: 'This Month' },
            { id: 'custom', label: 'Custom Range' }
          ].map((r) => (
            <button
              key={r.id}
              onClick={() => handleRangeChange(r.id)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeRange === r.id
                  ? 'bg-white text-primary-700 shadow-sm border border-slate-100'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Date inputs (custom date pickers) */}
        <div className="flex items-center space-x-2">
          <Calendar className="h-4 w-4 text-slate-400" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setActiveRange('custom');
            }}
            className="p-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-white"
          />
          <span className="text-slate-400 text-xs font-bold">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setActiveRange('custom');
            }}
            className="p-1.5 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 bg-white"
          />
        </div>

      </div>

      {/* Financial Statement metrics */}
      {plData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Sales Revenue</span>
              <p className="text-lg font-black text-slate-800">₹{(plData.total_sales || 0).toFixed(2)}</p>
            </div>
            <div className="p-2 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>

          <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gross Sales Profit</span>
              <p className="text-lg font-black text-slate-800">₹{(plData.sales_profit || 0).toFixed(2)}</p>
            </div>
            <div className="p-2 bg-purple-50 text-purple-800 rounded-xl border border-purple-100">
              <CircleDollarSign className="h-5 w-5" />
            </div>
          </div>

          <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Logged Overhead Costs</span>
              <p className="text-lg font-black text-rose-600">₹{(plData.total_expenses || 0).toFixed(2)}</p>
            </div>
            <div className="p-2 bg-rose-50 text-rose-800 rounded-xl border border-rose-100">
              <TrendingDown className="h-5 w-5" />
            </div>
          </div>

          <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Net Operating Profit</span>
              <p className={`text-lg font-black ${(plData.net_profit || 0) >= 0 ? 'text-primary-700' : 'text-red-600'}`}>
                ₹{(plData.net_profit || 0).toFixed(2)}
              </p>
            </div>
            <div className="p-2 bg-primary-50 text-primary-800 rounded-xl border border-primary-100/50">
              <Scale className="h-5 w-5" />
            </div>
          </div>
        </div>
      )}

      {/* Charts & detailed performance split layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Expenses Category Bar Chart */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm lg:col-span-2 space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Expense Item Distribution</h3>
          <div className="h-64">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                  <Tooltip formatter={(value) => [`₹${value.toFixed(2)}`, 'Amount']} />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-slate-400 font-bold text-center pt-24">No expenses recorded for this date range.</p>
            )}
          </div>
        </div>

        {/* Sales ratio and best seller log */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-5">
          <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Products & Cash Performance</h3>
          
          {dailyData && (
            <div className="space-y-4 text-xs font-semibold text-slate-600">
              
              {/* Cash vs UPI ratios */}
              <div className="space-y-2 border-b border-slate-50 pb-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                  <Coins className="h-3.5 w-3.5" />
                  <span>Clearing Payment Ratio</span>
                </span>
                <div className="grid grid-cols-2 gap-2 text-center pt-1">
                  <div className="p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-slate-400 font-bold">Cash</p>
                    <p className="text-sm font-extrabold text-slate-800">₹{(dailyData.cash_received || 0).toFixed(2)}</p>
                  </div>
                  <div className="p-2 bg-primary-50 text-primary-800 rounded-xl border border-primary-100/50">
                    <p className="text-primary-600 font-bold">Online / UPI</p>
                    <p className="text-sm font-extrabold text-primary-900">₹{(dailyData.online_received || 0).toFixed(2)}</p>
                  </div>
                </div>
              </div>

              {/* Top product logs */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
                  <Package className="h-3.5 w-3.5" />
                  <span>Top Selling Products Today</span>
                </span>
                
                {dailyData.top_selling && dailyData.top_selling.length > 0 ? (
                  <div className="space-y-1.5">
                    {dailyData.top_selling.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center p-2 border border-slate-50 rounded-lg">
                        <span className="text-slate-700 truncate max-w-[150px]">{item.product_name}</span>
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded">
                          {item.quantity} sold
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10px] font-bold text-slate-400 py-4 text-center">No sales registered today.</p>
                )}
              </div>

            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default Reports;
