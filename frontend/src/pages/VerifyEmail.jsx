import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MailCheck, RefreshCw, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, updateUser } = useAuth() || {};

  const tokenFromUrl = searchParams.get('token') || '';
  const [email, setEmail] = useState(user?.email || '');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState(tokenFromUrl ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const [devHint, setDevHint] = useState('');

  const verifyWithPayload = async (body) => {
    setStatus('verifying');
    setMessage('');
    try {
      const res = await api.post('/auth/verify-email', body);
      setStatus('verified');
      setMessage(res.data?.message || 'Your email address is verified.');
      if (updateUser && user) {
        updateUser({ ...user, is_verified: true });
      }
    } catch (err) {
      setStatus('error');
      setMessage(
        err?.response?.data?.detail || 'Could not verify email. Check your code or request a new link.'
      );
    }
  };

  useEffect(() => {
    if (tokenFromUrl) {
      verifyWithPayload({ token: tokenFromUrl });
    }
  }, [tokenFromUrl]);

  const handleCodeSubmit = (e) => {
    e.preventDefault();
    verifyWithPayload({ email, code });
  };

  const handleResend = async () => {
    if (!email) {
      setStatus('error');
      setMessage('Enter your email address first to resend verification.');
      return;
    }
    try {
      const res = await api.post('/auth/resend-verification', { email });
      setStatus('idle');
      setMessage(res.data?.message || 'Verification email sent.');
      if (res.data?.dev_code) {
        setDevHint(`Dev code: ${res.data.dev_code}`);
      }
    } catch (err) {
      setStatus('error');
      setMessage(err?.response?.data?.detail || 'Unable to resend verification email.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1C0D36] text-white px-3 py-1 text-xs font-bold">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            HIPAA 2026 · Email Verification
          </span>
        </div>

        <div className="h-12 w-12 rounded-2xl bg-blue-50 text-[#1D5CE5] flex items-center justify-center mb-4">
          <MailCheck className="h-6 w-6" />
        </div>

        <h1 className="text-xl font-black text-slate-900">Verify Your Account Email</h1>
        <p className="text-xs text-slate-500 mt-1">
          Confirm your email address to activate full clinical portal access, appointment alerts, and e-prescription notifications.
        </p>

        {message && (
          <div
            className={`mt-4 rounded-xl p-3.5 text-xs font-semibold flex items-start gap-2 ${
              status === 'verified'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : status === 'error'
                  ? 'bg-rose-50 text-rose-800 border border-rose-200'
                  : 'bg-blue-50 text-[#1D5CE5] border border-blue-200'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p>{message}</p>
              {devHint && <p className="mt-1 font-mono text-[11px]">{devHint}</p>}
            </div>
          </div>
        )}

        {status === 'verified' ? (
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-6 w-full rounded-xl bg-[#1D5CE5] hover:bg-[#1649B8] text-white py-3 text-xs font-bold transition"
          >
            Continue to Portal Sign In
          </button>
        ) : (
          <form onSubmit={handleCodeSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@healthconnect.org"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs outline-none focus:border-[#1D5CE5]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs tracking-widest font-mono outline-none focus:border-[#1D5CE5]"
              />
            </div>

            <button
              type="submit"
              disabled={status === 'verifying'}
              className="w-full rounded-xl bg-[#1D5CE5] hover:bg-[#1649B8] disabled:opacity-60 text-white py-3 text-xs font-bold transition"
            >
              {status === 'verifying' ? 'Verifying...' : 'Verify Email Code'}
            </button>

            <button
              type="button"
              onClick={handleResend}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 py-2.5 text-xs font-bold transition"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Resend Verification Link &amp; Code
            </button>
          </form>
        )}
      </div>
    </div>
  );
}