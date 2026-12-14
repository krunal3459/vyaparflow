import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Package,
  FileSpreadsheet,
  Users,
  CreditCard,
  MessageSquare,
  Truck,
  TrendingDown,
  BarChart3,
  Lightbulb,
  Bell,
  Settings,
  LogOut,
  Store,
  UserCheck
} from 'lucide-react';

const Sidebar = () => {
  const { user, shop, logout, token, API_URL } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnreadAlerts = async () => {
      if (!token) return;
      try {
        const res = await fetch(`${API_URL}/alerts`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const unread = data.filter(a => !a.read).length;
          setUnreadCount(unread);
        }
      } catch (err) {
        console.error("Failed to load alerts count", err);
      }
    };

    fetchUnreadAlerts();
    const interval = setInterval(fetchUnreadAlerts, 30000); // 30s polling for alerts
    return () => clearInterval(interval);
  }, [token]);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Inventory', path: '/inventory', icon: Package },
    { name: 'Invoices', path: '/invoices', icon: FileSpreadsheet },
    { name: 'Customers', path: '/customers', icon: Users },
    { name: 'Payments', path: '/payments', icon: CreditCard },
    { name: 'WhatsApp Drafts', path: '/whatsapp', icon: MessageSquare },
    { name: 'Deliveries', path: '/deliveries', icon: Truck },
    { name: 'Expenses', path: '/expenses', icon: TrendingDown },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
    { name: 'AI Insights', path: '/ai-insights', icon: Lightbulb },
    { name: 'Alerts', path: '/alerts', icon: Bell, badge: unreadCount },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-100 flex flex-col h-screen sticky top-0">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-50 flex items-center space-x-3">
        <div className="p-2 bg-primary-600 rounded-lg text-white">
          <Store className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-extrabold text-slate-800 text-lg leading-tight">VyaparFlow AI</h1>
          <span className="text-xs font-semibold text-primary-600 uppercase tracking-wider">Kirana Agent</span>
        </div>
      </div>

      {/* Shop Name Banner */}
      {shop && (
        <div className="mx-4 mt-4 px-3 py-2 bg-primary-50 rounded-lg border border-primary-100/50 flex items-center space-x-2">
          <Store className="h-4 w-4 text-primary-700" />
          <span className="text-xs font-bold text-primary-800 truncate">{shop.name}</span>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-md shadow-primary-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <div className="flex items-center space-x-3">
                <Icon className="h-4 w-4" />
                <span>{item.name}</span>
              </div>
              {item.badge > 0 && (
                <span className="px-2 py-0.5 text-xs font-bold bg-rose-500 text-white rounded-full">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User Info & Logout */}
      {user && (
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-3 mb-3">
            <div className="p-1.5 bg-slate-200 rounded-full text-slate-700">
              <UserCheck className="h-4 w-4" />
            </div>
            <div className="truncate">
              <p className="text-xs font-bold text-slate-800 capitalize leading-tight">{user.username}</p>
              <span className="inline-block text-[10px] font-semibold bg-primary-100 text-primary-800 px-1.5 py-0.2 rounded uppercase">
                {user.role}
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center space-x-2 px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;
