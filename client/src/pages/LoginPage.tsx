import React, { useState } from 'react';
import { Lock, Mail, Sparkles } from 'lucide-react';
import { apiRequest, setToken } from '../services/api';
import { UserProfile } from '../types/astro';

interface Props {
  onLoginSuccess: (user: UserProfile) => void;
}

export const LoginPage: React.FC<Props> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('owner@vakyaastro.com');
  const [password, setPassword] = useState('Vakya@2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(res.token);
      onLoginSuccess(res.user);
    } catch (err: any) {
      setError(err.message || 'Login failed');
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
        <div className="flex flex-col items-center text-center">
          <img
            src="/images/thiruvalluvar-portrait.jpg"
            alt="Thiruvalluvar"
            className="h-24 w-24 rounded-full border-2 border-[#D4AF37] object-cover shadow-lg"
          />
          <h1 className="font-serif-luxury mt-4 text-2xl font-bold tracking-widest text-[#D4AF37]">
            VAKYA ASTRO
          </h1>
          <p className="text-xs font-medium tracking-wider text-[#C9C0AE]">
            PROFESSIONAL EDITION • ANCIENT WISDOM. INTELLIGENT ASTROLOGY.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#EAE2D0]">Email Address</label>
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
            <label className="mb-1 block text-xs font-medium text-[#EAE2D0]">Password</label>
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

          {error && <div className="rounded-lg border border-red-500/40 bg-red-950/40 p-2.5 text-xs text-red-300">{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8860B] py-2.5 text-sm font-semibold text-[#070B16] shadow-lg transition hover:brightness-110 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? 'Authenticating...' : 'Sign In to VAKYA ASTRO'}
          </button>
        </form>

        <div className="mt-5 border-t border-[#D4AF37]/20 pt-4">
          <div className="mb-2 text-[11px] font-medium text-[#C9C0AE]">Quick Role Access (Demo Password: Vakya@2026)</div>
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
      </div>
    </div>
  );
};
