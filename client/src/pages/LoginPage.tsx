import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, Mail, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { getT } from '../i18n/translations';
import { apiRequest, setToken } from '../services/api';
import { AppLanguage, UserProfile } from '../types/astro';

interface Props {
  language: AppLanguage;
  onLanguageChange: (lang: AppLanguage) => void;
  onLoginSuccess: (user: UserProfile) => void;
}

type AuthMode = 'login' | 'forgot' | 'otp' | 'reset' | 'invite';

export const LoginPage: React.FC<Props> = ({ language, onLanguageChange, onLoginSuccess }) => {
  const t = getT(language);
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('owner@vakyaastro.com');
  const [password, setPassword] = useState('Vakya@2026');
  const [totpRequired, setTotpRequired] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);

  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [inviteToken, setInviteToken] = useState('');

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const resetMessages = () => {
    setError('');
    setInfo('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const payload: Record<string, string> = { email, password };
      if (totpRequired || totpCode.trim()) {
        if (useRecovery && recoveryCode.trim()) payload.recoveryCode = recoveryCode.trim();
        else if (totpCode.trim()) payload.totpCode = totpCode.trim();
      }
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setToken(res.token);
      onLoginSuccess(res.user);
    } catch (err: any) {
      if (err?.data?.twoFactorRequired) {
        setTotpRequired(true);
      }
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; emailDelivery?: string; emailNote?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      const note = res.emailDelivery === 'BLOCKED' ? ` (${res.emailNote || 'Email provider not configured'})` : '';
      setInfo(`${res.message}${note}`);
      setMode('otp');
    } catch (err: any) {
      setError(err.message || 'Could not process recovery request');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await apiRequest<{ verified: boolean; resetToken: string }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp: otp.trim() }),
      });
      setResetToken(res.resetToken);
      setInfo('OTP verified. Enter a strong new password (min 12 chars, upper/lower/digit/symbol).');
      setMode('reset');
    } catch (err: any) {
      setError(err.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ resetToken, newPassword }),
      });
      setInfo('Password updated. Sign in with your new password.');
      setPassword('');
      setNewPassword('');
      setOtp('');
      setResetToken('');
      setMode('login');
    } catch (err: any) {
      setError(err.message || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await apiRequest<{ activated: boolean; email: string; role: string }>('/auth/accept-invitation', {
        method: 'POST',
        body: JSON.stringify({ token: inviteToken.trim(), password: newPassword }),
      });
      setInfo(`Account activated for ${res.email} (${res.role}). You may sign in now.`);
      setEmail(res.email);
      setPassword('');
      setNewPassword('');
      setInviteToken('');
      setMode('login');
    } catch (err: any) {
      setError(err.message || 'Invitation acceptance failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#070B16] p-4">
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
        <img
          src="/images/thiruvalluvar-portrait.jpg"
          alt="Thiruvalluvar"
          className="h-[460px] w-[460px] rounded-full object-cover opacity-[0.06]"
        />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#D4AF37]/35 bg-[#0B1222]/95 p-8 shadow-2xl backdrop-blur-md">
        <div className="mb-3 flex justify-end">
          <select
            aria-label="Language Selector"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as AppLanguage)}
            className="rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-2.5 py-1 text-xs text-[#FBF8F1]"
          >
            <option value="ta">தமிழ்</option>
            <option value="en">English</option>
            <option value="tanglish">Tanglish</option>
          </select>
        </div>

        <div className="flex flex-col items-center text-center">
          <img
            src="/images/thiruvalluvar-portrait.jpg"
            alt="Thiruvalluvar"
            className="h-24 w-24 rounded-full border-2 border-[#D4AF37] object-cover shadow-lg"
          />
          <h1 className="font-serif-luxury mt-4 text-2xl font-bold tracking-widest text-[#D4AF37]">
            {t.appTitle}
          </h1>
          <p className="text-xs font-medium tracking-wider text-[#C9C0AE]">
            {t.login.subtitle}
          </p>
        </div>

        {error && <div className="mt-4 rounded-lg border border-red-500/40 bg-red-950/40 p-2.5 text-xs text-red-300">{error}</div>}
        {info && <div className="mt-4 rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-2.5 text-xs text-emerald-200">{info}</div>}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#EAE2D0]">{t.common.email}</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-[#D4AF37]/70" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#070B16] py-2 pl-9 pr-3 text-sm text-[#FBF8F1] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#EAE2D0]">{t.common.password}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#D4AF37]/70" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#070B16] py-2 pl-9 pr-3 text-sm text-[#FBF8F1] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            {totpRequired && (
              <div className="rounded-xl border border-[#D4AF37]/30 bg-[#070B16] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#D4AF37]">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <ShieldCheck className="h-4 w-4" />
                    {useRecovery ? '2FA Recovery Code' : 'Authenticator 6-Digit Code'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setUseRecovery(!useRecovery)}
                    className="text-[11px] underline text-[#C9C0AE] hover:text-[#D4AF37]"
                  >
                    {useRecovery ? 'Use TOTP Code' : 'Use Recovery Code'}
                  </button>
                </div>
                {useRecovery ? (
                  <input
                    type="text"
                    required
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value)}
                    placeholder="Enter 8-char recovery code"
                    className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0B1222] px-3 py-1.5 text-sm text-[#FBF8F1]"
                  />
                ) : (
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    placeholder="6-digit TOTP code"
                    className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#0B1222] px-3 py-1.5 text-sm tracking-widest text-[#FBF8F1]"
                  />
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8860B] py-2.5 text-sm font-semibold text-[#070B16] shadow-lg transition hover:brightness-110 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? t.login.authenticating : t.login.button}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#C9C0AE]">
              <button type="button" onClick={() => { resetMessages(); setMode('forgot'); }} className="hover:text-[#D4AF37] underline">
                Forgot Password / OTP Reset
              </button>
              <button type="button" onClick={() => { resetMessages(); setMode('invite'); }} className="hover:text-[#D4AF37] underline">
                Accept Employee Invite
              </button>
            </div>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="mt-6 space-y-4">
            <div className="text-xs font-semibold text-[#D4AF37] flex items-center gap-1.5">
              <KeyRound className="h-4 w-4" /> Password Recovery (Email OTP)
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Account email"
              className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-2 text-sm text-[#FBF8F1]"
            />
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-[#D4AF37] py-2 text-sm font-semibold text-[#070B16] disabled:opacity-60">
              {loading ? 'Sending...' : 'Request OTP'}
            </button>
            <div className="flex justify-between text-[11px] text-[#C9C0AE]">
              <button type="button" onClick={() => { resetMessages(); setMode('login'); }} className="flex items-center gap-1 hover:text-[#D4AF37]">
                <ArrowLeft className="h-3 w-3" /> Back to Login
              </button>
              <button type="button" onClick={() => { resetMessages(); setMode('otp'); }} className="underline hover:text-[#D4AF37]">
                Already have OTP?
              </button>
            </div>
          </form>
        )}

        {mode === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div className="text-xs font-semibold text-[#D4AF37]">Verify 6-Digit Email OTP</div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-2 text-sm text-[#FBF8F1]"
            />
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit OTP"
              className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-2 text-sm tracking-widest text-[#FBF8F1]"
            />
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-[#D4AF37] py-2 text-sm font-semibold text-[#070B16] disabled:opacity-60">
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
            <button type="button" onClick={() => { resetMessages(); setMode('login'); }} className="flex items-center gap-1 text-[11px] text-[#C9C0AE] hover:text-[#D4AF37]">
              <ArrowLeft className="h-3 w-3" /> Back to Login
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            <div className="text-xs font-semibold text-[#D4AF37]">Set New Strong Password</div>
            <input
              type="password"
              required
              minLength={12}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 12 chars (upper, lower, digit, symbol)"
              className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-2 text-sm text-[#FBF8F1]"
            />
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-[#D4AF37] py-2 text-sm font-semibold text-[#070B16] disabled:opacity-60">
              {loading ? 'Updating...' : 'Reset Password'}
            </button>
          </form>
        )}

        {mode === 'invite' && (
          <form onSubmit={handleAcceptInvitation} className="mt-6 space-y-4">
            <div className="text-xs font-semibold text-[#D4AF37] flex items-center gap-1.5">
              <UserPlus className="h-4 w-4" /> Accept Employee Invitation
            </div>
            <input
              type="text"
              required
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              placeholder="Paste invitation token"
              className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-2 text-sm text-[#FBF8F1]"
            />
            <input
              type="password"
              required
              minLength={12}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Choose password (min 12 chars, upper/lower/digit/symbol)"
              className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#070B16] px-3 py-2 text-sm text-[#FBF8F1]"
            />
            <button type="submit" disabled={loading} className="w-full rounded-lg bg-[#D4AF37] py-2 text-sm font-semibold text-[#070B16] disabled:opacity-60">
              {loading ? 'Activating...' : 'Activate Account'}
            </button>
            <button type="button" onClick={() => { resetMessages(); setMode('login'); }} className="flex items-center gap-1 text-[11px] text-[#C9C0AE] hover:text-[#D4AF37]">
              <ArrowLeft className="h-3 w-3" /> Back to Login
            </button>
          </form>
        )}

        {mode === 'login' && (
          <div className="mt-5 border-t border-[#D4AF37]/20 pt-4">
            <div className="mb-2 text-[11px] font-medium text-[#C9C0AE]">{t.login.quickRole}</div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'Owner', email: 'owner@vakyaastro.com' },
                { label: 'Admin', email: 'admin@vakyaastro.com' },
                { label: 'Operator', email: 'operator@vakyaastro.com' },
              ].map((r) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => {
                    setEmail(r.email);
                    setPassword('Vakya@2026');
                  }}
                  className="rounded-md border border-[#D4AF37]/25 bg-[#121B31] py-1.5 text-xs text-[#EAE2D0] hover:border-[#D4AF37]"
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
