import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Store, KeyRound, User, UserCog } from 'lucide-react';

const Register = () => {
  const { register, error } = useAuth();
  const navigate = useNavigate();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin'); // admin = Owner, staff = Staff
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setLocalError("Please fill in all fields.");
      return;
    }
    
    setLoading(true);
    setLocalError(null);
    const success = await register(username, password, role);
    setLoading(false);
    
    if (success) {
      if (role === 'admin') {
        navigate('/shop-setup');
      } else {
        navigate('/');
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-100 shadow-xl overflow-hidden p-8 space-y-6">
        
        {/* Header Branding */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="p-3 bg-primary-600 rounded-2xl text-white shadow-lg shadow-primary-200">
            <Store className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">VyaparFlow AI</h2>
          <p className="text-sm text-slate-500 font-medium">Create a new Shop Account</p>
        </div>

        {/* Alerts */}
        {(error || localError) && (
          <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs font-semibold text-rose-600">
            {localError || error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider" htmlFor="username">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. rajesh_store"
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider" htmlFor="password">Password</label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">Account Role</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('admin')}
                className={`py-2 px-3 border rounded-xl text-xs font-bold flex flex-col items-center justify-center space-y-1.5 transition-all ${
                  role === 'admin'
                    ? 'border-primary-600 bg-primary-50 text-primary-700'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <UserCog className="h-4 w-4" />
                <span>Shop Owner (Admin)</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('staff')}
                className={`py-2 px-3 border rounded-xl text-xs font-bold flex flex-col items-center justify-center space-y-1.5 transition-all ${
                  role === 'staff'
                    ? 'border-primary-600 bg-primary-50 text-primary-700'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <User className="h-4 w-4" />
                <span>Shop Helper (Staff)</span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 shadow-md shadow-primary-200 active:scale-95 transition-all flex justify-center items-center"
          >
            {loading ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
            ) : "Register Account"}
          </button>
        </form>

        {/* Footer */}
        <div className="text-center pt-2 border-t border-slate-50">
          <p className="text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-primary-600 hover:text-primary-700">
              Login here
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
};

export default Register;
