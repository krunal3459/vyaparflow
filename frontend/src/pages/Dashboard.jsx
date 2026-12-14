import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  TrendingUp,
  TrendingDown,
  CircleDollarSign,
  AlertTriangle,
  Truck,
  Lightbulb,
  ArrowUpRight,
  Package2,
  FileText,
  User
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  Cell
} from 'recharts';

const Dashboard = () => {
  const { token, API_URL } = useAuth();
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await fetch(`${API_URL}/dashboard/summary`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (!response.ok) {
          throw new Error('Failed to load dashboard data');
        }
        const summaryData = await response.json();
        setData(summaryData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchDashboard();
    }
  }, [token]);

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
        Error loading dashboard: {error}
      </div>
    );
  }

  const { summary, recent_invoices, sales_chart, inventory_chart } = data;

  const kpis = [
    {
      title: "Today's Sales",
      value: `₹${summary.today_sales.toFixed(2)}`,
      color: "bg-emerald-50 text-emerald-800 border-emerald-100/50",
      icon: TrendingUp,
    },
    {
      title: "Today's Expenses",
      value: `₹${summary.today_expenses.toFixed(2)}`,
      color: "bg-rose-50 text-rose-800 border-rose-100/50",
      icon: TrendingDown,
    },
    {
      title: "Net Profit",
      value: `₹${summary.net_profit.toFixed(2)}`,
      color: summary.net_profit >= 0 ? "bg-primary-50 text-primary-800 border-primary-100/50" : "bg-red-50 text-red-800 border-red-100/50",
      icon: CircleDollarSign,
    },
    {
      title: "Pending Payments",
      value: `₹${summary.pending_payments.toFixed(2)}`,
      color: "bg-amber-50 text-amber-800 border-amber-100/50",
      icon: AlertTriangle,
    },
    {
      title: "Low Stock Items",
      value: summary.low_stock_count,
      color: summary.low_stock_count > 0 ? "bg-red-50 text-red-800 border-red-100/50" : "bg-slate-50 text-slate-800 border-slate-100",
      icon: Package2,
      link: "/inventory?filter=low_stock"
    },
    {
      title: "Active Deliveries",
      value: summary.active_deliveries_count,
      color: "bg-blue-50 text-blue-800 border-blue-100/50",
      icon: Truck,
      link: "/deliveries"
    }
  ];

  // Palette for inventory categories chart
  const COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#6366f1'];

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Vyapar Dashboard</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Store summary & operations overview</p>
        </div>
        <div className="flex space-x-2">
          <Link
            to="/invoices/create"
            className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md shadow-primary-200 active:scale-95 transition-all"
          >
            <span>+ Create Invoice</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          const CardContent = (
            <div className={`p-5 rounded-2xl border bg-white shadow-sm flex items-center justify-between transition-all ${kpi.link ? 'hover:shadow-md cursor-pointer' : ''}`}>
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{kpi.title}</span>
                <p className="text-2xl font-black text-slate-800">{kpi.value}</p>
              </div>
              <div className={`p-3 rounded-xl border ${kpi.color}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
          return kpi.link ? (
            <Link key={idx} to={kpi.link}>
              {CardContent}
            </Link>
          ) : (
            <div key={idx}>{CardContent}</div>
          );
        })}
      </div>

      {/* AI Advice tip of the day */}
      <div className="bg-gradient-to-r from-primary-950 to-primary-900 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 translate-x-6 translate-y-6">
          <Lightbulb className="h-64 w-64" />
        </div>
        <div className="relative z-10 flex items-start space-x-4">
          <div className="p-3 bg-white/10 rounded-xl text-amber-300 border border-white/10">
            <Lightbulb className="h-6 w-6 animate-pulse" />
          </div>
          <div className="space-y-1 flex-1">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-primary-300 uppercase tracking-wider">AI Business Agent Suggestion</span>
              <Link to="/ai-insights" className="text-xs font-bold text-primary-300 hover:text-white flex items-center space-x-1">
                <span>View All Insights</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
            <p className="text-sm font-semibold leading-relaxed text-slate-100">{summary.ai_tip}</p>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sales Chart (last 7 days) */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Weekly Performance Trend</h3>
            <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">Last 7 Days</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales_chart} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="expensesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ec4899" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ec4899" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #f1f5f9', borderRadius: '12px' }}
                  formatter={(value) => [`₹${value.toFixed(2)}`]}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
                <Area type="monotone" dataKey="sales" name="Sales Revenue" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#salesGrad)" />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#ec4899" strokeWidth={2} fillOpacity={1} fill="url(#expensesGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inventory Category summary Chart */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Inventory Breakdown</h3>
          <div className="h-72 flex flex-col justify-between">
            {inventory_chart.length > 0 ? (
              <>
                <div className="flex-1 min-h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={inventory_chart} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="category" stroke="#94a3b8" fontSize={9} tickLine={false} />
                      <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                      <Tooltip formatter={(value) => [`${value} units`, 'Quantity']} />
                      <Bar dataKey="quantity" fill="#8b5cf6" radius={[4, 4, 0, 0]}>
                        {inventory_chart.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-bold text-slate-500 max-h-[80px] overflow-y-auto">
                  {inventory_chart.map((entry, index) => (
                    <div key={index} className="flex items-center space-x-1.5 truncate">
                      <span className="h-2 w-2 rounded-full inline-block shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                      <span className="truncate">{entry.category} ({entry.quantity})</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-xs font-semibold text-slate-400">
                No inventory categories logged.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Bottom Section: Recent Invoices */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Recent Invoices</h3>
          <Link to="/invoices" className="text-xs font-bold text-primary-600 hover:text-primary-700 flex items-center space-x-1">
            <span>View All Invoices</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="pb-3">Invoice Number</th>
                <th className="pb-3">Customer</th>
                <th className="pb-3">Grand Total</th>
                <th className="pb-3">Date</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm font-semibold text-slate-700">
              {recent_invoices.length > 0 ? (
                recent_invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/50 transition-all">
                    <td className="py-3.5 font-bold text-primary-700">{inv.invoice_number}</td>
                    <td className="py-3.5 flex items-center space-x-2">
                      <div className="p-1 bg-slate-100 rounded-full text-slate-500">
                        <User className="h-3.5 w-3.5" />
                      </div>
                      <span>{inv.customer_name}</span>
                    </td>
                    <td className="py-3.5 text-slate-900 font-extrabold">₹{inv.grand_total.toFixed(2)}</td>
                    <td className="py-3.5 text-xs text-slate-400 font-medium">
                      {new Date(inv.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="py-3.5">
                      <span className={`inline-block px-2 py-0.5 text-xs font-bold rounded-full uppercase ${
                        inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                        inv.status === 'partially_paid' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                        'bg-rose-50 text-rose-700 border border-rose-100'
                      }`}>
                        {inv.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        to={`/invoices/${inv.id}`}
                        className="text-xs font-bold text-primary-600 hover:text-primary-700 bg-primary-50 px-3 py-1.5 rounded-lg border border-primary-100 hover:bg-primary-100/50 transition-all inline-flex items-center space-x-1"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>View</span>
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-xs font-bold text-slate-400">
                    No invoices generated yet. Click "+ Create Invoice" to start!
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

export default Dashboard;
