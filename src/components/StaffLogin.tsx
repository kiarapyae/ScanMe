import React, { useState } from 'react';
import { useTranslation } from '../lib/i18n.tsx';
import { StaffUser } from '../types.ts';

interface StaffLoginProps {
  onLoginSuccess: (token: string, user: StaffUser) => void;
}

export default function StaffLogin({ onLoginSuccess }: StaffLoginProps) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent, customEmail?: string, customPassword?: string) => {
    e?.preventDefault();
    setError('');
    setLoading(true);

    const loginEmail = customEmail || email;
    const loginPassword = customPassword || password;

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || t('login.error'));
      }

      onLoginSuccess(data.token, data.user);
    } catch (err: any) {
      setError(err.message || t('login.error'));
    } finally {
      setLoading(false);
    }
  };

  const quickLogins = [
    { role: 'KITCHEN_STAFF', label: 'role.kitchen_staff', email: 'kitchen1@scanme.com' },
    { role: 'CASHIER_WAITER', label: 'role.cashier_waiter', email: 'cashier1@scanme.com' },
    { role: 'BRANCH_MANAGER', label: 'role.branch_manager', email: 'manager1@scanme.com' },
    { role: 'BRAND_ADMIN', label: 'role.brand_admin', email: 'brand@scanme.com' },
    { role: 'SUPER_ADMIN', label: 'role.super_admin', email: 'admin@saas.com' },
  ];

  return (
    <div id="staff-login-card" className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
      <div className="bg-[#1e2d2b] px-6 py-8 text-center text-white">
        <h2 id="login-heading" className="text-2xl font-bold tracking-tight">{t('login.title')}</h2>
        <p id="login-subheading" className="text-emerald-100/80 text-xs mt-1">{t('login.desc')}</p>
      </div>

      <div className="p-6">
        {error && (
          <div id="login-error-alert" className="mb-4 p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-lg border border-red-100">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">
              {t('login.email')}
            </label>
            <input
              id="input-login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. manager1@scanme.com"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#61907e] text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide mb-1">
              {t('login.password')}
            </label>
            <input
              id="input-login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#61907e] text-sm"
              required
            />
          </div>

          <button
            id="btn-login-submit"
            type="submit"
            disabled={loading}
            className="w-full bg-[#1e2d2b] hover:bg-[#283b38] text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center shadow-md disabled:bg-slate-400"
          >
            {loading ? t('cust.ordering') : t('btn.login')}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-gray-200"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-gray-500 font-semibold tracking-wider">Demo Quick Access</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {quickLogins.map((ql) => (
            <button
              id={`btn-quick-login-${ql.role.toLowerCase()}`}
              key={ql.role}
              onClick={(e) => handleLogin(e as any, ql.email, 'password123')}
              className="px-3 py-2 bg-gray-50 hover:bg-[#61907e]/10 border border-gray-200 hover:border-[#61907e]/30 rounded-lg text-left transition-all group"
            >
              <div className="text-[11px] font-bold text-gray-800 group-hover:text-[#1e2d2b] truncate">
                {t(ql.label)}
              </div>
              <div className="text-[9px] text-gray-400 font-mono truncate">{ql.email}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
