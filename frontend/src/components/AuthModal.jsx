import React, { useState } from 'react';
import { Store, Shield, User, AlertCircle, Loader2, ArrowRight, Clock, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ onNotify }) {
  const { login, register, loading, authError, setAuthError } = useAuth();
  const [tab, setTab] = useState('login'); // 'login' | 'register'

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState('CUSTOMER');

  const handleDemoFill = (role) => {
    setTab('login');
    if (role === 'ADMIN') {
      setLoginEmail('admin@freshcart.com');
      setLoginPassword('pass123');
    } else {
      setLoginEmail('jane@example.com');
      setLoginPassword('pass123');
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    try {
      const u = await login(loginEmail, loginPassword);
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Welcome back to GroKart, ${u.email}!`,
        });
      }
    } catch {
      // error handled by AuthContext
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    try {
      const u = await register(regName, regEmail, regPassword, regRole);
      if (onNotify) {
        onNotify({
          type: 'success',
          message: `Account created! Welcome to GroKart, ${u.email}`,
        });
      }
    } catch {
      // error handled by AuthContext
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 bg-white rounded-3xl border border-[#e8e8e8] shadow-xl overflow-hidden">
      
      {/* Brand Header (Blinkit Yellow & Green) */}
      <div className="bg-[#f8cb46] p-7 text-center text-slate-900 relative">
        <div className="inline-block bg-white text-black font-black text-3xl tracking-tighter px-4 py-1.5 rounded-2xl shadow-xs mb-2">
          Gro<span className="text-[#0c831f]">Kart</span>
        </div>
        <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-900 mt-1">
          <Clock className="w-3.5 h-3.5 text-[#0c831f]" />
          <span>India's 10-Minute Automated Fulfillment</span>
        </div>

        {/* Tab switch */}
        <div className="flex bg-black/10 p-1 rounded-xl mt-5 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setAuthError(null);
            }}
            className={`flex-1 py-2 rounded-lg transition-all ${
              tab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-800 hover:text-black'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setAuthError(null);
            }}
            className={`flex-1 py-2 rounded-lg transition-all ${
              tab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-800 hover:text-black'
            }`}
          >
            Create Account
          </button>
        </div>
      </div>

      <div className="p-7 space-y-5">
        {/* Quick Demo Autofill Pills */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-2">
            One-Click Demo Credentials
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleDemoFill('CUSTOMER')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white hover:bg-emerald-50 hover:text-[#0c831f] hover:border-emerald-300 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-colors shadow-2xs"
            >
              <User className="w-3.5 h-3.5 text-[#0c831f]" />
              Customer Demo
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('ADMIN')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white hover:bg-blue-50 hover:text-blue-800 hover:border-blue-300 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-colors shadow-2xs"
            >
              <Shield className="w-3.5 h-3.5 text-blue-600" />
              Admin Demo
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {authError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Error:</span> {authError}
            </div>
          </div>
        )}

        {/* Login Form */}
        {tab === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="e.g. jane@example.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-[#e8e8e8] focus:border-[#0c831f] rounded-xl focus:outline-none focus:bg-white transition-all font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-[#e8e8e8] focus:border-[#0c831f] rounded-xl focus:outline-none focus:bg-white transition-all font-medium text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-[#0c831f] hover:bg-[#076116] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-xs disabled:opacity-50 active:scale-99"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In to GroKart</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          /* Register Form */
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                placeholder="Jane Shopper"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-[#e8e8e8] focus:border-[#0c831f] rounded-xl focus:outline-none focus:bg-white transition-all font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="jane@example.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-[#e8e8e8] focus:border-[#0c831f] rounded-xl focus:outline-none focus:bg-white transition-all font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-[#e8e8e8] focus:border-[#0c831f] rounded-xl focus:outline-none focus:bg-white transition-all font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Role
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegRole('CUSTOMER')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    regRole === 'CUSTOMER'
                      ? 'bg-emerald-50 text-[#0c831f] border-[#0c831f] ring-2 ring-emerald-500/20'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  CUSTOMER
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('ADMIN')}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    regRole === 'ADMIN'
                      ? 'bg-blue-50 text-blue-800 border-blue-400 ring-2 ring-blue-500/20'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  ADMIN
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-[#0c831f] hover:bg-[#076116] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 shadow-xs disabled:opacity-50 active:scale-99"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Registering...</span>
                </>
              ) : (
                <>
                  <span>Create GroKart Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
