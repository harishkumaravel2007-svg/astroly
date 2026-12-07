import React, { useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';

interface Props {
  onUnlocked: () => void;
  onCancel: () => void;
}

export const SittingPasswordGate: React.FC<Props> = ({ onUnlocked, onCancel }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ unlocked: boolean }>('/sitting/verify', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      if (res.unlocked) {
        setPassword('');
        onUnlocked();
      }
    } catch {
      setError('கடவுச்சொல் தவறாக உள்ளது');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-8 max-w-md rounded-2xl border border-[#D4AF37]/35 bg-[#0B1222] p-6 shadow-2xl">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-serif-luxury text-lg font-bold text-[#D4AF37]">சிட்டிங் பாதுகாப்பு</h2>
          <p className="text-xs text-[#C9C0AE]">சிட்டிங் (அமைப்புகள்) பகுதியைத் திறக்க கடவுச்சொல் அவசியம்.</p>
        </div>
      </div>

      {error && (
        <div className="mb-3 rounded-lg border border-red-500/40 bg-red-950/40 p-2.5 text-xs text-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#EAE2D0]">சிட்டிங் கடவுச்சொல்லை உள்ளிடுக</label>
          <div className="relative">
            <Lock className="absolute left-3 top-2.5 h-4 w-4 text-[#D4AF37]/70" />
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="கடவுச்சொல்"
              className="w-full rounded-lg border border-[#D4AF37]/30 bg-[#070B16] py-2 pl-9 pr-3 text-sm text-[#FBF8F1] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-1 rounded-lg border border-[#D4AF37]/30 bg-[#121B31] px-3 py-2 text-xs text-[#EAE2D0]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> திரும்பு
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 rounded-lg bg-[#D4AF37] py-2 text-xs font-semibold text-[#070B16] disabled:opacity-60"
          >
            {loading ? 'சரிபார்க்கப்படுகிறது...' : 'திறக்கவும்'}
          </button>
        </div>
      </form>
    </div>
  );
};
