import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Bell,
  Check,
  AlertTriangle,
  Calendar,
  CreditCard,
  TrendingDown,
  Clock,
  Sparkles,
  Inbox
} from 'lucide-react';

const Alerts = () => {
  const { token, API_URL } = useAuth();

  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('unread'); // 'unread' or 'all'
  const [loading, setLoading] = useState(true);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/alerts`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAlerts(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAlerts();
    }
  }, [token]);

  const handleMarkAsRead = async (alertId) => {
    try {
      const res = await fetch(`${API_URL}/alerts/${alertId}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        // Optimistically update read status locally
        setAlerts(alerts.map(a => a.id === alertId ? { ...a, read: true } : a));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = alerts.filter(a => !a.read);
    try {
      await Promise.all(
        unread.map(a =>
          fetch(`${API_URL}/alerts/${a.id}/read`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
          })
        )
      );
      setAlerts(alerts.map(a => ({ ...a, read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const filteredAlerts = alerts.filter(a => filter === 'all' || !a.read);

  const getAlertIcon = (type) => {
    switch (type) {
      case 'low_stock':
        return { icon: AlertTriangle, color: 'text-amber-600 bg-amber-50 border-amber-100' };
      case 'near_expiry':
        return { icon: Calendar, color: 'text-red-600 bg-red-50 border-red-100' };
      case 'pending_payment':
      case 'unpaid_invoice':
        return { icon: CreditCard, color: 'text-rose-600 bg-rose-50 border-rose-100' };
      case 'negative_profit':
        return { icon: TrendingDown, color: 'text-rose-700 bg-rose-50 border-rose-100' };
      default:
        return { icon: Bell, color: 'text-slate-600 bg-slate-50 border-slate-100' };
    }
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
      </div>
    );
  }

  const unreadCount = alerts.filter(a => !a.read).length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Notification Alerts</h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Low stock warnings, near expiry notices, and customer credit balance indicators</p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-all"
          >
            <Check className="h-4 w-4" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex justify-between items-center bg-white p-3 border border-slate-100 rounded-2xl shadow-sm">
        <div className="flex border border-slate-200 rounded-xl p-0.5 bg-slate-50/50">
          <button
            onClick={() => setFilter('unread')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filter === 'unread'
                ? 'bg-white text-primary-700 shadow-sm border border-slate-100'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              filter === 'all'
                ? 'bg-white text-primary-700 shadow-sm border border-slate-100'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            All Notifications ({alerts.length})
          </button>
        </div>
      </div>

      {/* Alerts Feed */}
      <div className="space-y-3">
        {filteredAlerts.length > 0 ? (
          filteredAlerts.map((alt) => {
            const config = getAlertIcon(alt.type);
            const Icon = config.icon;
            return (
              <div
                key={alt.id}
                className={`bg-white border rounded-2xl p-4 shadow-sm flex items-start justify-between space-x-4 transition-all hover:shadow-md ${
                  alt.read ? 'opacity-60 border-slate-100' : 'border-slate-100 border-l-4 border-l-primary-500'
                }`}
              >
                <div className="flex items-start space-x-3.5">
                  <div className={`p-2.5 rounded-xl border shrink-0 ${config.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <p className={`text-xs font-bold ${alt.read ? 'text-slate-600' : 'text-slate-800'}`}>
                      {alt.message}
                    </p>
                    <span className="text-[10px] text-slate-400 font-bold block flex items-center space-x-1">
                      <Clock className="h-3 w-3" />
                      <span>{new Date(alt.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                    </span>
                  </div>
                </div>

                {!alt.read && (
                  <button
                    onClick={() => handleMarkAsRead(alt.id)}
                    className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg border border-transparent hover:border-slate-200 transition-all shrink-0"
                    title="Mark as read"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })
        ) : (
          <div className="bg-white border border-slate-100 rounded-2xl py-16 text-center shadow-sm space-y-4">
            <Inbox className="h-10 w-10 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-slate-700">All Clear!</h4>
              <p className="text-xs text-slate-400 font-semibold max-w-sm mx-auto">
                No active notifications found.
              </p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default Alerts;
