import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Lightbulb,
  Sparkles,
  TrendingUp,
  Package,
  CreditCard,
  CheckCircle,
  HelpCircle,
  AlertCircle
} from 'lucide-react';

const AiAdvice = () => {
  const { token, API_URL } = useAuth();

  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/ai/insights`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setInsights(data);
      } else {
        throw new Error('Failed to load insights');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchInsights();
    }
  }, [token]);

  const handleGenerateAdvice = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/ai/generate-advice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        // Prepend new insights to state
        setInsights(data);
      } else {
        throw new Error('Failed to trigger AI advice engine.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
      </div>
    );
  }

  // Get icons based on content keywords
  const getInsightIcon = (content) => {
    const text = (content || '').toLowerCase();
    if (text.includes('stock') || text.includes('restock') || text.includes('butter') || text.includes('rice')) {
      return { icon: Package, color: 'text-amber-600 bg-amber-50 border-amber-100' };
    }
    if (text.includes('payment') || text.includes('reminder') || text.includes('credit') || text.includes('outstanding')) {
      return { icon: CreditCard, color: 'text-rose-600 bg-rose-50 border-rose-100' };
    }
    return { icon: TrendingUp, color: 'text-primary-700 bg-primary-50 border-primary-100/50' };
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight flex items-center space-x-2">
            <Sparkles className="h-6 w-6 text-primary-600" />
            <span>AI Business Advisor</span>
          </h1>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Smart optimization insights compiled from stock quantities, sales margins, and bills</p>
        </div>

        <button
          onClick={handleGenerateAdvice}
          disabled={generating}
          className="flex items-center space-x-2 bg-primary-600 hover:bg-primary-700 disabled:bg-slate-300 text-white px-4 py-2.5 rounded-xl text-sm font-bold shadow-md shadow-primary-200 active:scale-95 transition-all"
        >
          {generating ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          <span>{generating ? "Running Analysis..." : "Analyze Shop Data"}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs font-semibold text-rose-600">
          {error}
        </div>
      )}

      {/* Advisory Banner explanation */}
      <div className="bg-gradient-to-r from-primary-950 to-primary-900 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 translate-x-6 translate-y-6">
          <Lightbulb className="h-64 w-64" />
        </div>
        <div className="relative z-10 flex items-start space-x-4">
          <div className="p-3 bg-white/10 rounded-xl text-amber-300 border border-white/10 shrink-0">
            <Lightbulb className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-extrabold">How VyaparFlow AI Works</h3>
            <p className="text-xs text-slate-300 leading-relaxed font-semibold">
              Our agent monitors sales velocities, identifies low-stocked baselines, categorizes high pending receivables, and checks utility cost fractions. 
              If a Gemini API key is configured, it sends context data to generate personalized recommendations. Otherwise, it defaults to a smart local rule-based engine.
            </p>
          </div>
        </div>
      </div>

      {/* Insights list */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Business Optimization Insights</h3>

        {insights.length > 0 ? (
          <div className="space-y-3">
            {insights.map((ins) => {
              const config = getInsightIcon(ins.content);
              const Icon = config.icon;
              return (
                <div key={ins.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm flex items-start space-x-4 hover:shadow-md transition-all">
                  <div className={`p-3 rounded-xl border shrink-0 ${config.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-sm font-bold text-slate-800 leading-relaxed">{ins.content}</p>
                    <span className="text-[10px] text-slate-400 font-bold block">
                      Generated: {new Date(ins.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-slate-100 rounded-2xl py-12 text-center shadow-sm space-y-4">
            <AlertCircle className="h-10 w-10 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-slate-700">No Insights Yet</h4>
              <p className="text-xs text-slate-400 font-semibold max-w-sm mx-auto">
                We haven't compiled any business reports yet. Click "Analyze Shop Data" to scan your transactions!
              </p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default AiAdvice;
