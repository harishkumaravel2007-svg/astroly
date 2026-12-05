import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  MonitorSmartphone,
  UserPlus,
  SlidersHorizontal,
  History,
  Database,
  CheckCircle2,
  Download,
  RotateCcw,
  Award,
  HardDrive,
  Upload,
  Link2,
  Trash2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { apiRequest, downloadWithAuth } from '../services/api';
import { toTamilRole } from '../i18n/tamilLabels';

export interface CustomerOption {
  id: string;
  name: string;
  phone?: string;
}

export interface ManagedUser {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  twoFactorEnabled?: boolean;
  overrides?: Array<{ code: string; granted: boolean }>;
}

export interface PermissionDef {
  id: string;
  code: string;
  description?: string;
}

// ============================================================================
// 1. Account Security Panel (TOTP 2FA Setup/Disable + Active Sessions)
// ============================================================================
export const AccountSecurityPanel: React.FC<{
  onLogout?: () => void;
}> = ({ onLogout }) => {
  const [setupData, setSetupData] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [enableCode, setEnableCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [disablePassword, setDisablePassword] = useState('');
  const [sessions, setSessions] = useState<
    Array<{
      id: string;
      deviceInfo?: string;
      ipAddress?: string;
      lastActiveAt?: string;
      expiresAt?: string;
      isCurrent?: boolean;
    }>
  >([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadSessions = useCallback(async () => {
    try {
      const res = await apiRequest<any>('/auth/sessions');
      setSessions(res.sessions || []);
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'அமர்வுகளை ஏற்ற முடியவில்லை' });
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleSetup2FA = async () => {
    setLoading(true);
    setMsg(null);
    try {
      const res = await apiRequest<any>('/auth/2fa/setup', { method: 'POST' });
      setSetupData({ secret: res.secret, otpauthUri: res.otpauthUri });
      setRecoveryCodes([]);
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'இரு-படி சரிபார்ப்பு அமைப்பு தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await apiRequest<any>('/auth/2fa/enable', {
        method: 'POST',
        body: JSON.stringify({ code: enableCode.trim() }),
      });
      setRecoveryCodes(res.recoveryCodes || []);
      setSetupData(null);
      setEnableCode('');
      setMsg({ type: 'ok', text: 'இரு-படி சரிபார்ப்பு இயக்கப்பட்டது. மீட்புக் குறியீடுகளைப் பாதுகாப்பாகச் சேமிக்கவும்.' });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'தவறான சரிபார்ப்புக் குறியீடு' });
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disablePassword) return;
    setLoading(true);
    setMsg(null);
    try {
      await apiRequest<any>('/auth/2fa/disable', {
        method: 'POST',
        body: JSON.stringify({ password: disablePassword }),
      });
      setDisablePassword('');
      setRecoveryCodes([]);
      setSetupData(null);
      setMsg({ type: 'ok', text: 'இரு-படி சரிபார்ப்பு நிறுத்தப்பட்டது.' });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'இரு-படி சரிபார்ப்பை நிறுத்த முடியவில்லை' });
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeSession = async (id: string) => {
    setLoading(true);
    setMsg(null);
    try {
      await apiRequest<any>(`/auth/sessions/${id}`, { method: 'DELETE' });
      await loadSessions();
      setMsg({ type: 'ok', text: 'அமர்வு ரத்து செய்யப்பட்டது.' });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'அமர்வை ரத்து செய்ய முடியவில்லை' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutAll = async () => {
    setLoading(true);
    setMsg(null);
    try {
      await apiRequest<any>('/auth/logout-all', { method: 'POST' });
      setMsg({ type: 'ok', text: 'அனைத்து அமர்வுகளும் ரத்து செய்யப்பட்டன. வெளியேறுகிறது...' });
      if (onLogout) {
        setTimeout(onLogout, 800);
      }
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'அனைத்து அமர்வுகளையும் ரத்து செய்ய முடியவில்லை' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
          <ShieldCheck className="h-4 w-4" /> கணக்கு பாதுகாப்பு (இரு-படி சரிபார்ப்பு மற்றும் செயலில் உள்ள அமர்வுகள்)
        </div>
        <button
          type="button"
          onClick={loadSessions}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-[#C9C0AE] hover:text-white"
        >
          <RefreshCw className="h-3 w-3" /> புதுப்பி
        </button>
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs ${
            msg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* TOTP 2FA */}
        <div className="rounded-xl border border-white/10 bg-[#070B16] p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F7F1E3]">
            <KeyRound className="h-4 w-4 text-[#D4AF37]" /> அங்கீகார செயலி (இரு-படி சரிபார்ப்பு)
          </div>
          <p className="text-[11px] text-[#9E9585]">
            6-இலக்க அங்கீகாரக் குறியீடு மற்றும் ஒருமுறை மீட்புக் குறியீடுகள் மூலம் உங்கள் கணக்கைப் பாதுகாக்கவும்.
          </p>

          {!setupData ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleSetup2FA}
              className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16] hover:bg-[#e1be49] disabled:opacity-60"
            >
              இரு-படி சரிபார்ப்பு இரகசியக் குறியீடு உருவாக்கு
            </button>
          ) : (
            <form onSubmit={handleEnable2FA} className="space-y-2.5">
              <div className="rounded-lg border border-[#D4AF37]/30 bg-[#0B1222] p-2.5 text-[11px] space-y-1">
                <div className="text-[#9E9585]">கைமுறை அமைப்புக் குறியீடு:</div>
                <div className="font-mono text-[#D4AF37] break-all select-all">{setupData.secret}</div>
                <div className="text-[#9E9585] pt-1">இணைப்பு முகவரி:</div>
                <div className="font-mono text-[10px] text-[#C9C0AE] break-all select-all">{setupData.otpauthUri}</div>
              </div>
              <div className="flex gap-2">
                <input
                  value={enableCode}
                  onChange={(e) => setEnableCode(e.target.value)}
                  placeholder="6-இலக்கக் குறியீட்டை உள்ளிடவும்"
                  maxLength={6}
                  required
                  className="flex-1 rounded-lg border border-white/10 bg-[#0B1222] px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#070B16] disabled:opacity-60"
                >
                  சரிபார்த்து இயக்கு
                </button>
              </div>
            </form>
          )}

          {recoveryCodes.length > 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-amber-200">
                இந்த {recoveryCodes.length} ஒருமுறை மீட்புக் குறியீடுகளை இப்போது சேமிக்கவும்:
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-[#F7F1E3]">
                {recoveryCodes.map((c) => (
                  <span key={c} className="rounded bg-[#070B16] px-2 py-1 text-center select-all">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleDisable2FA} className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
            <input
              type="password"
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              placeholder="இரு-படி சரிபார்ப்பை நிறுத்த தற்போதைய கடவுச்சொல்"
              className="flex-1 min-w-[180px] rounded-lg border border-white/10 bg-[#0B1222] px-3 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              disabled={loading || !disablePassword}
              className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
            >
              இரு-படி சரிபார்ப்பை நிறுத்து
            </button>
          </form>
        </div>

        {/* Active Sessions */}
        <div className="rounded-xl border border-white/10 bg-[#070B16] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F7F1E3]">
              <MonitorSmartphone className="h-4 w-4 text-[#D4AF37]" /> செயலில் உள்ள அமர்வுகள் ({sessions.length})
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleLogoutAll}
              className="rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/10"
            >
              அனைத்து சாதனங்களிலிருந்தும் வெளியேறு
            </button>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {sessions.length === 0 ? (
              <div className="text-[11px] text-[#9E9585]">செயலில் உள்ள அமர்வுகள் இல்லை.</div>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0B1222] px-3 py-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#F7F1E3]">
                      {s.deviceInfo || 'வலை அமர்வு'}{' '}
                      {s.isCurrent && (
                        <span className="ml-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                          தற்போதையது
                        </span>
                      )}
                    </div>
                    <div className="text-[#9E9585] truncate">
                      முகவரி: {s.ipAddress || '—'} · செயலில்:{' '}
                      {s.lastActiveAt ? new Date(s.lastActiveAt).toLocaleString('ta-IN') : '—'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleRevokeSession(s.id)}
                    className="shrink-0 rounded border border-rose-500/30 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-500/10"
                  >
                    ரத்து செய்
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. Employee Governance Panel (Invitations, Permission Overrides, Activity)
// ============================================================================
export const EmployeeGovernancePanel: React.FC<{
  users: ManagedUser[];
  roles: string[];
  permissions: PermissionDef[];
  onRefresh: () => void;
}> = ({ users, roles, permissions, onRefresh }) => {
  const [invEmail, setInvEmail] = useState('');
  const [invName, setInvName] = useState('');
  const [invRole, setInvRole] = useState(roles[1] || 'SENIOR_ASTROLOGER');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [overridesMap, setOverridesMap] = useState<Record<string, 'default' | 'grant' | 'deny'>>({});
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId],
  );

  useEffect(() => {
    if (!selectedUser) {
      setOverridesMap({});
      setActivityLogs([]);
      return;
    }
    const next: Record<string, 'default' | 'grant' | 'deny'> = {};
    for (const ov of selectedUser.overrides || []) {
      next[ov.code] = ov.granted ? 'grant' : 'deny';
    }
    setOverridesMap(next);
    (async () => {
      try {
        const res = await apiRequest<any>(`/admin/users/${selectedUser.id}/activity`);
        setActivityLogs(res.logs || res.activity || []);
      } catch {
        setActivityLogs([]);
      }
    })();
  }, [selectedUser]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await apiRequest<any>('/admin/invitations', {
        method: 'POST',
        body: JSON.stringify({ email: invEmail, name: invName, roleName: invRole }),
      });
      setInvEmail('');
      setInvName('');
      setMsg({
        type: 'ok',
        text: `${res.invitation?.email || invEmail} (${toTamilRole(res.invitation?.roleName || invRole)}) அழைப்பு உருவாக்கப்பட்டது.`,
      });
      onRefresh();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'அழைப்பை அனுப்ப முடியவில்லை' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveOverrides = async () => {
    if (!selectedUser) return;
    setLoading(true);
    setMsg(null);
    try {
      const overrides = Object.entries(overridesMap)
        .filter(([, state]) => state !== 'default')
        .map(([code, state]) => ({ code, granted: state === 'grant' }));
      await apiRequest<any>(`/admin/users/${selectedUser.id}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ overrides }),
      });
      setMsg({ type: 'ok', text: `${selectedUser.name} அனுமதிகள் புதுப்பிக்கப்பட்டன.` });
      onRefresh();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'அனுமதிகளைப் புதுப்பிக்க முடியவில்லை' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
        <UserPlus className="h-4 w-4" /> பணியாளர் அழைப்புகள், அனுமதி மாற்றங்கள் மற்றும் செயல்பாடுகள்
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs ${
            msg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Invitation Form */}
      <form onSubmit={handleInvite} className="grid grid-cols-1 md:grid-cols-4 gap-2">
        <input
          value={invName}
          onChange={(e) => setInvName(e.target.value)}
          placeholder="அழைக்கப்படுபவரின் முழுப் பெயர்"
          required
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        />
        <input
          type="email"
          value={invEmail}
          onChange={(e) => setInvEmail(e.target.value)}
          placeholder="மின்னஞ்சல்"
          required
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        />
        <select
          value={invRole}
          onChange={(e) => setInvRole(e.target.value)}
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {toTamilRole(r)}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#070B16] disabled:opacity-60"
        >
          பணியாளர் அழைப்பு அனுப்பு
        </button>
      </form>

      {/* Select Employee for Overrides & Activity */}
      <div className="pt-2 border-t border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#C9C0AE]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#D4AF37]" /> அனுமதி & செயல்பாடு காணப் பணியாளரைத் தேர்ந்தெடுக்கவும்:
          </div>
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-1.5 text-xs text-white min-w-[240px]"
          >
            <option value="">-- பணியாளரைத் தேர்ந்தெடுக்கவும் --</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({toTamilRole(u.role)}) {u.isActive ? '' : '[இடைநீக்கம்]'}
              </option>
            ))}
          </select>
        </div>

        {selectedUser && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/10 bg-[#070B16] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-[#F7F1E3]">
                  அனுமதி மாற்றங்கள் — {selectedUser.name}
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSaveOverrides}
                  className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-[#070B16] disabled:opacity-60"
                >
                  மாற்றங்களைச் சேமி
                </button>
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {permissions.map((perm) => {
                  const val = overridesMap[perm.code] || 'default';
                  return (
                    <div
                      key={perm.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/5 bg-[#0B1222] px-2.5 py-1.5 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[#F7F1E3] truncate">{perm.code}</div>
                        {perm.description && (
                          <div className="text-[10px] text-[#9E9585] truncate">{perm.description}</div>
                        )}
                      </div>
                      <select
                        value={val}
                        onChange={(e) =>
                          setOverridesMap((prev) => ({
                            ...prev,
                            [perm.code]: e.target.value as 'default' | 'grant' | 'deny',
                          }))
                        }
                        className="rounded border border-white/10 bg-[#070B16] px-2 py-1 text-[11px] text-white"
                      >
                        <option value="default">பொறுப்பு இயல்புநிலை</option>
                        <option value="grant">அனுமதி வழங்கு</option>
                        <option value="deny">அனுமதி மறு</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#070B16] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F7F1E3]">
                <History className="h-3.5 w-3.5 text-[#D4AF37]" /> சமீபத்திய பணியாளர் செயல்பாடுகள் ({activityLogs.length})
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 text-[11px]">
                {activityLogs.length === 0 ? (
                  <div className="text-[#9E9585]">இந்தப் பயனருக்குச் செயல்பாட்டுப் பதிவுகள் இல்லை.</div>
                ) : (
                  activityLogs.map((log: any, idx: number) => (
                    <div
                      key={log.id || idx}
                      className="rounded-lg border border-white/5 bg-[#0B1222] px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="truncate">
                        <span className="font-semibold text-[#D4AF37]">{log.action}</span>
                        {log.resource && <span className="text-[#C9C0AE]"> · {log.resource}</span>}
                      </div>
                      <span className="shrink-0 text-[10px] text-[#9E9585]">
                        {log.createdAt ? new Date(log.createdAt).toLocaleString('ta-IN') : '—'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 3. Encrypted Backup Management Panel
// ============================================================================
export const EncryptedBackupPanel: React.FC<{
  isOwner: boolean;
}> = ({ isOwner }) => {
  const [backups, setBackups] = useState<any[]>([]);
  const [retentionCount, setRetentionCount] = useState<number>(10);
  const [restoreTargetId, setRestoreTargetId] = useState<string | null>(null);
  const [restoreConfirmText, setRestoreConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadBackups = useCallback(async () => {
    try {
      const res = await apiRequest<any>('/admin/backups');
      setBackups(res.backups || []);
      if (typeof res.retentionCount === 'number') setRetentionCount(res.retentionCount);
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'காப்புப் பிரதிகளை ஏற்ற முடியவில்லை' });
    }
  }, []);

  useEffect(() => {
    loadBackups();
  }, [loadBackups]);

  const handleCreateEncrypted = async () => {
    setLoading(true);
    setMsg(null);
    try {
      const res = await apiRequest<any>('/admin/backups/encrypted', { method: 'POST' });
      setMsg({ type: 'ok', text: `மறைகுறியாக்கப்பட்ட காப்புப் பிரதி உருவாக்கப்பட்டது: ${res.backup?.fileName || 'பதிவு'}` });
      await loadBackups();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'காப்புப் பிரதி உருவாக்கம் தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  const handleExportEncrypted = async () => {
    setLoading(true);
    setMsg(null);
    try {
      await downloadWithAuth('/admin/backups/encrypted/export', 'vakya_backup_export.enc.json', {
        method: 'POST',
      });
      setMsg({ type: 'ok', text: 'மறைகுறியாக்கப்பட்ட காப்புப் பிரதி ஏற்றுமதி செய்யப்பட்டது.' });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'ஏற்றுமதி தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id: string) => {
    setLoading(true);
    setMsg(null);
    try {
      const res = await apiRequest<any>(`/admin/backups/${id}/verify`, { method: 'POST' });
      setMsg({
        type: res.verified ? 'ok' : 'err',
        text: res.verified
          ? `காப்புப் பிரதி தனிமைப்படுத்தப்பட்ட தரவுத்தளத்தில் சரிபார்க்கப்பட்டது (${res.isolatedCustomerCount ?? 0} வாடிக்கையாளர்கள்).`
          : 'காப்புப் பிரதி ஒருமைப்பாடு சரிபார்ப்பு தோல்வியடைந்தது.',
      });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'சரிபார்ப்பு தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRetention = async () => {
    setLoading(true);
    setMsg(null);
    try {
      await apiRequest<any>('/admin/backups/retention', {
        method: 'PUT',
        body: JSON.stringify({ retentionCount: Number(retentionCount) }),
      });
      setMsg({ type: 'ok', text: `${retentionCount} காப்புப் பிரதிகள் வைத்திருக்கும்படி கொள்கை புதுப்பிக்கப்பட்டது.` });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'கொள்கையைப் புதுப்பிக்க முடியவில்லை' });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmedRestore = async () => {
    if (!restoreTargetId || restoreConfirmText !== 'RESTORE') return;
    setLoading(true);
    setMsg(null);
    try {
      const res = await apiRequest<any>(`/admin/backups/${restoreTargetId}/restore`, { method: 'POST' });
      setMsg({
        type: 'ok',
        text: `மீட்டெடுப்பு முடிந்தது (${res.restoredCustomers ?? 0} வாடிக்கையாளர்கள்). முந்தைய பாதுகாப்புப் பதிவு: ${res.preRestoreBackupId || 'சேமிக்கப்பட்டது'}.`,
      });
      setRestoreTargetId(null);
      setRestoreConfirmText('');
      await loadBackups();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'மீட்டெடுப்பு தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
          <Database className="h-4 w-4" /> மறைகுறியாக்கப்பட்ட காப்புப் பிரதி மற்றும் மீட்டெடுப்பு
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={handleCreateEncrypted}
            className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16] disabled:opacity-60"
          >
            மறைகுறியாக்கப்பட்ட காப்புப் பிரதி உருவாக்கு
          </button>
          {isOwner && (
            <button
              type="button"
              disabled={loading}
              onClick={handleExportEncrypted}
              className="rounded-lg border border-[#D4AF37]/40 px-3 py-1.5 text-xs text-[#D4AF37] hover:bg-[#D4AF37]/10 disabled:opacity-60"
            >
              காப்புக் கோப்பை ஏற்றுமதி செய்
            </button>
          )}
        </div>
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs ${
            msg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {isOwner && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#070B16] px-3 py-2 text-xs">
          <span className="text-[#C9C0AE]">காப்புப் பிரதி தக்கவைப்பு எண்ணிக்கை:</span>
          <input
            type="number"
            min={1}
            max={100}
            value={retentionCount}
            onChange={(e) => setRetentionCount(Number(e.target.value))}
            className="w-20 rounded border border-white/10 bg-[#0B1222] px-2 py-1 text-xs text-white"
          />
          <button
            type="button"
            disabled={loading}
            onClick={handleSaveRetention}
            className="rounded border border-white/15 px-2.5 py-1 text-[11px] text-[#F7F1E3] hover:bg-white/5"
          >
            தக்கவைப்பைச் சேமி
          </button>
        </div>
      )}

      {restoreTargetId && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-200">
            <AlertTriangle className="h-4 w-4" /> தரவுத்தள மீட்டெடுப்பை உறுதிப்படுத்துக (உரிமையாளர் மட்டும்)
          </div>
          <p className="text-[11px] text-rose-100/90">
            தரவுகளை மாற்றும் முன் தானாகப் பாதுகாப்புக் காப்புப் பிரதி எடுக்கப்படும். தொடர{' '}
            <span className="font-mono font-bold">RESTORE</span> எனத் தட்டச்சு செய்யவும்.
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              value={restoreConfirmText}
              onChange={(e) => setRestoreConfirmText(e.target.value)}
              placeholder="உறுதிப்படுத்த RESTORE என உள்ளிடவும்"
              className="rounded-lg border border-rose-400/40 bg-[#070B16] px-3 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              disabled={loading || restoreConfirmText !== 'RESTORE'}
              onClick={handleConfirmedRestore}
              className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              மீட்டெடுப்பை இயக்கு
            </button>
            <button
              type="button"
              onClick={() => {
                setRestoreTargetId(null);
                setRestoreConfirmText('');
              }}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#C9C0AE]"
            >
              ரத்து செய்
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[10px] uppercase text-[#9E9585]">
            <tr>
              <th className="py-2">கோப்பு</th>
              <th>முறை</th>
              <th>நிலை</th>
              <th>அளவு</th>
              <th>உருவாக்கப்பட்டது</th>
              <th className="text-right">செயல்கள்</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {backups.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-4 text-center text-[#9E9585]">
                  மறைகுறியாக்கப்பட்ட காப்புப் பிரதிகள் எதுவும் இல்லை.
                </td>
              </tr>
            ) : (
              backups.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 font-mono text-[11px] text-[#F7F1E3]">
                    {b.fileName}
                    {b.checksumSha256 && (
                      <div className="text-[10px] text-[#9E9585]">சரிபார்ப்பு: {String(b.checksumSha256).slice(0, 14)}...</div>
                    )}
                  </td>
                  <td className="text-[#C9C0AE]">{b.triggerType === 'SCHEDULED' ? 'திட்டமிடப்பட்டது' : 'கைமுறை'}</td>
                  <td>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                      {b.status}
                    </span>
                  </td>
                  <td className="text-[#C9C0AE]">{b.sizeBytes ? `${(b.sizeBytes / 1024).toFixed(1)} கி.பை.` : '—'}</td>
                  <td className="text-[#9E9585]">{b.createdAt ? new Date(b.createdAt).toLocaleString('ta-IN') : '—'}</td>
                  <td className="text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleVerify(b.id)}
                      className="inline-flex items-center gap-1 rounded border border-emerald-500/30 px-2 py-1 text-[10px] text-emerald-300 hover:bg-emerald-500/10"
                    >
                      <CheckCircle2 className="h-3 w-3" /> சரிபார்
                    </button>
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => downloadWithAuth(`/admin/backups/${b.id}/download`, b.fileName)}
                          className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[10px] text-[#C9C0AE] hover:text-white"
                        >
                          <Download className="h-3 w-3" /> பதிவிறக்கு
                        </button>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => {
                            setRestoreTargetId(b.id);
                            setRestoreConfirmText('');
                          }}
                          className="inline-flex items-center gap-1 rounded border border-rose-500/30 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-500/10"
                        >
                          <RotateCcw className="h-3 w-3" /> மீட்டெடு
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// 4. License Management Panel (OWNER Only)
// ============================================================================
export const LicenseManagementPanel: React.FC = () => {
  const [licenses, setLicenses] = useState<any[]>([]);
  const [planType, setPlanType] = useState<'TRIAL' | 'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [maxDevices, setMaxDevices] = useState(3);
  const [offlineGraceDays, setOfflineGraceDays] = useState(7);
  const [notes, setNotes] = useState('');
  const [issuedKey, setIssuedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadLicenses = useCallback(async () => {
    try {
      const res = await apiRequest<any>('/admin/licenses');
      setLicenses(res.licenses || []);
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'உரிமங்களை ஏற்ற முடியவில்லை' });
    }
  }, []);

  useEffect(() => {
    loadLicenses();
  }, [loadLicenses]);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    setIssuedKey(null);
    try {
      const res = await apiRequest<any>('/admin/licenses', {
        method: 'POST',
        body: JSON.stringify({
          planType,
          paymentStatus: planType === 'TRIAL' ? 'TRIAL' : 'MANUAL_OWNER_ISSUED',
          maxDevices: Number(maxDevices),
          offlineGraceDays: Number(offlineGraceDays),
          notes: notes || undefined,
        }),
      });
      setIssuedKey(res.licenseKey || null);
      setNotes('');
      setMsg({ type: 'ok', text: `உரிமம் வழங்கப்பட்டது.` });
      await loadLicenses();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'உரிமம் வழங்குதல் தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  const handleRenew = async (id: string) => {
    setLoading(true);
    try {
      await apiRequest<any>(`/admin/licenses/${id}/renew`, {
        method: 'POST',
        body: JSON.stringify({ additionalDays: 30 }),
      });
      setMsg({ type: 'ok', text: 'உரிமம் 30 நாட்களுக்குப் புதுப்பிக்கப்பட்டது.' });
      await loadLicenses();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'புதுப்பித்தல் தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (id: string) => {
    setLoading(true);
    try {
      await apiRequest<any>(`/admin/licenses/${id}/revoke`, { method: 'POST' });
      setMsg({ type: 'ok', text: 'உரிமம் ரத்து செய்யப்பட்டது.' });
      await loadLicenses();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'ரத்து செய்தல் தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
        <Award className="h-4 w-4" /> உரிமம் மற்றும் சாதனக் கட்டுப்பாடு (உரிமையாளர்)
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs ${
            msg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {issuedKey && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
          <div className="text-amber-200 font-semibold">புதிய உரிமச் சாவி (ஒருமுறை மட்டுமே காட்டப்படும்):</div>
          <div className="font-mono text-[#F7F1E3] mt-1 select-all">{issuedKey}</div>
        </div>
      )}

      <form onSubmit={handleIssue} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        <select
          value={planType}
          onChange={(e) => setPlanType(e.target.value as any)}
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        >
          <option value="TRIAL">சோதனை</option>
          <option value="MONTHLY">மாதாந்திரம்</option>
          <option value="YEARLY">ஆண்டு</option>
        </select>
        <input
          type="number"
          min={1}
          max={50}
          value={maxDevices}
          onChange={(e) => setMaxDevices(Number(e.target.value))}
          placeholder="அதிகபட்ச சாதனங்கள்"
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        />
        <input
          type="number"
          min={1}
          max={90}
          value={offlineGraceDays}
          onChange={(e) => setOfflineGraceDays(Number(e.target.value))}
          placeholder="இணையமில்லாச் சலுகை நாட்கள்"
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        />
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="குறிப்புகள் (விருப்பம்)"
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#070B16] disabled:opacity-60"
        >
          உரிமம் வழங்கு
        </button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[10px] uppercase text-[#9E9585]">
            <tr>
              <th className="py-2">சாவி முன்னொட்டு</th>
              <th>திட்டம்</th>
              <th>நிலை</th>
              <th>சாதனங்கள்</th>
              <th>காலாவதி</th>
              <th className="text-right">செயல்கள்</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {licenses.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-4 text-center text-[#9E9585]">
                  இதுவரை உரிமங்கள் எதுவும் வழங்கப்படவில்லை.
                </td>
              </tr>
            ) : (
              licenses.map((lic) => (
                <tr key={lic.id}>
                  <td className="py-2 font-mono text-[#F7F1E3]">{lic.keyPrefix || lic.id.slice(0, 8)}</td>
                  <td className="text-[#C9C0AE]">{lic.planType === 'TRIAL' ? 'சோதனை' : lic.planType === 'MONTHLY' ? 'மாதாந்திரம்' : 'ஆண்டு'}</td>
                  <td>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        lic.status === 'ACTIVE'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {lic.status === 'ACTIVE' ? 'செயலில்' : lic.status === 'REVOKED' ? 'ரத்து' : lic.status}
                    </span>
                  </td>
                  <td className="text-[#C9C0AE]">
                    {Array.isArray(lic.activations) ? lic.activations.length : 0} / {lic.maxDevices}
                  </td>
                  <td className="text-[#9E9585]">
                    {lic.expiresAt ? new Date(lic.expiresAt).toLocaleDateString('ta-IN') : '—'}
                  </td>
                  <td className="text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleRenew(lic.id)}
                      className="rounded border border-emerald-500/30 px-2 py-1 text-[10px] text-emerald-300 hover:bg-emerald-500/10"
                    >
                      +30 நாட்கள் நீட்டி
                    </button>
                    <button
                      type="button"
                      disabled={loading || lic.status === 'REVOKED'}
                      onClick={() => handleRevoke(lic.id)}
                      className="rounded border border-rose-500/30 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-500/10 disabled:opacity-40"
                    >
                      ரத்து செய்
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ============================================================================
// 5. Supabase Private Storage Panel
// ============================================================================
const STORAGE_BUCKETS = [
  'astro-pdf-reports',
  'customer-documents',
  'profile-images',
  'encrypted-backups',
] as const;

const BUCKET_LABELS: Record<string, string> = {
  'astro-pdf-reports': 'சாதக அறிக்கைகள் (தனிப்பட்டது)',
  'customer-documents': 'வாடிக்கையாளர் ஆவணங்கள் (தனிப்பட்டது)',
  'profile-images': 'சுயவிவரப் படங்கள் (தனிப்பட்டது)',
  'encrypted-backups': 'மறைகுறியாக்கப்பட்ட காப்புப் பிரதிகள் (தனிப்பட்டது)',
};

export const SupabaseStoragePanel: React.FC<{
  isOwner: boolean;
  customers: CustomerOption[];
}> = ({ isOwner, customers }) => {
  const [status, setStatus] = useState<{ configured?: boolean; buckets?: any[] } | null>(null);
  const [bucket, setBucket] = useState<string>('astro-pdf-reports');
  const [customerId, setCustomerId] = useState<string>('');
  const [items, setItems] = useState<any[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [signedPreview, setSignedPreview] = useState<{ url: string; expiresInSeconds: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const visibleBuckets = isOwner
    ? STORAGE_BUCKETS
    : STORAGE_BUCKETS.filter((b) => b !== 'encrypted-backups');

  const loadStatus = useCallback(async () => {
    try {
      const res = await apiRequest<any>('/storage/supabase/status');
      setStatus(res);
    } catch {
      setStatus(null);
    }
  }, []);

  const loadMetadata = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ bucket });
      if (customerId) params.set('customerId', customerId);
      const res = await apiRequest<any>(`/storage/supabase/metadata?${params.toString()}`);
      setItems(res.items || []);
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'சேமிப்பகக் கோப்புகளைப் பட்டியலிட முடியவில்லை' });
    } finally {
      setLoading(false);
    }
  }, [bucket, customerId]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  const handleEnsureBuckets = async () => {
    setLoading(true);
    setMsg(null);
    try {
      await apiRequest<any>('/storage/supabase/buckets/ensure', { method: 'POST' });
      setMsg({ type: 'ok', text: '4 தனிப்பட்ட மேகக்கணி சேமிப்பகப் பெட்டகங்களும் சரிபார்க்கப்பட்டன.' });
      await loadStatus();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'பெட்டகச் சரிபார்ப்பு தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setLoading(true);
    setMsg(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const idx = result.indexOf(',');
          resolve(idx >= 0 ? result.slice(idx + 1) : result);
        };
        reader.onerror = () => reject(new Error('கோப்பைப் படிக்க முடியவில்லை'));
        reader.readAsDataURL(selectedFile);
      });

      const res = await apiRequest<any>('/storage/supabase/upload', {
        method: 'POST',
        body: JSON.stringify({
          bucket,
          customerId: customerId || undefined,
          fileName: selectedFile.name,
          mimeType: selectedFile.type || 'application/octet-stream',
          contentBase64: base64,
        }),
      });
      setSelectedFile(null);
      setMsg({ type: 'ok', text: `பாதுகாப்பாகப் பதிவேற்றப்பட்டது: ${res.objectPath}` });
      await loadMetadata();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'பதிவேற்றம் தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  const handleSignedUrl = async (objectPath: string) => {
    setLoading(true);
    setMsg(null);
    try {
      const res = await apiRequest<any>('/storage/supabase/signed-url', {
        method: 'POST',
        body: JSON.stringify({
          bucket,
          customerId: customerId || undefined,
          objectPath,
          expiresInSeconds: 60,
        }),
      });
      setSignedPreview({ url: res.signedUrl, expiresInSeconds: res.expiresInSeconds || 60 });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'தற்காலிக இணைப்பு உருவாக்க முடியவில்லை' });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (objectPath: string, name: string) => {
    setLoading(true);
    setMsg(null);
    try {
      const params = new URLSearchParams({ bucket, objectPath });
      if (customerId) params.set('customerId', customerId);
      await downloadWithAuth(`/storage/supabase/download?${params.toString()}`, name);
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'பதிவிறக்கம் தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (objectPath: string) => {
    setLoading(true);
    setMsg(null);
    try {
      await apiRequest<any>('/storage/supabase/object', {
        method: 'DELETE',
        body: JSON.stringify({
          bucket,
          customerId: customerId || undefined,
          objectPath,
        }),
      });
      setMsg({ type: 'ok', text: `நீக்கப்பட்டது: ${objectPath}` });
      await loadMetadata();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'நீக்கம் தோல்வியடைந்தது' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
          <HardDrive className="h-4 w-4" /> தனிப்பட்ட மேகக்கணி சேமிப்பகம்
          {status && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] ${
                status.configured ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-200'
              }`}
            >
              {status.configured ? 'இணைக்கப்பட்டது (தனிப்பட்டது)' : 'கட்டமைக்கப்படவில்லை'}
            </span>
          )}
        </div>
        {isOwner && (
          <button
            type="button"
            disabled={loading}
            onClick={handleEnsureBuckets}
            className="rounded-lg border border-[#D4AF37]/40 px-3 py-1.5 text-xs text-[#D4AF37] hover:bg-[#D4AF37]/10"
          >
            4 தனிப்பட்ட பெட்டகங்களைச் சரிபார்
          </button>
        )}
      </div>

      {msg && (
        <div
          className={`rounded-xl border px-3 py-2 text-xs ${
            msg.type === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Bucket & Customer Selector + Upload */}
      <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
        <select
          value={bucket}
          onChange={(e) => {
            setBucket(e.target.value);
            setSignedPreview(null);
          }}
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        >
          {visibleBuckets.map((b) => (
            <option key={b} value={b}>
              {BUCKET_LABELS[b] || b}
            </option>
          ))}
        </select>

        <select
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        >
          <option value="">அனைத்து / பொதுப் பதிவுகள்</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} {c.phone ? `(${c.phone})` : ''}
            </option>
          ))}
        </select>

        <input
          type="file"
          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
          className="text-xs text-[#C9C0AE] file:mr-2 file:rounded-lg file:border-0 file:bg-white/10 file:px-2.5 file:py-1.5 file:text-xs file:text-white"
        />

        <button
          type="submit"
          disabled={loading || !selectedFile}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#070B16] disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5" /> தனிப்பட்ட பெட்டகத்தில் பதிவேற்று
        </button>
      </form>

      {signedPreview && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs space-y-1">
          <div className="font-semibold text-emerald-200">
            தற்காலிகப் பாதுகாப்பு இணைப்பு ({signedPreview.expiresInSeconds} வினாடிகளில் காலாவதியாகும்):
          </div>
          <a
            href={signedPreview.url}
            target="_blank"
            rel="noreferrer"
            className="block font-mono text-[11px] text-emerald-100 underline break-all"
          >
            {signedPreview.url}
          </a>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[10px] uppercase text-[#9E9585]">
            <tr>
              <th className="py-2">கோப்புப் பாதை</th>
              <th>வகை / அளவு</th>
              <th>புதுப்பிக்கப்பட்டது</th>
              <th className="text-right">செயல்கள்</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {items.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-4 text-center text-[#9E9585]">
                  இந்தப் பெட்டகத்தில் கோப்புகள் எதுவும் இல்லை.
                </td>
              </tr>
            ) : (
              items.map((item: any, idx: number) => {
                const objectPath = item.objectPath || item.path || item.name;
                const displayName = item.name || objectPath;
                const sizeBytes = item.sizeBytes ?? item.metadata?.size;
                const mimeType = item.mimeType || item.metadata?.mimetype || '—';
                return (
                  <tr key={objectPath || idx}>
                    <td className="py-2 font-mono text-[11px] text-[#F7F1E3] break-all">{objectPath}</td>
                    <td className="text-[#C9C0AE]">
                      {mimeType}
                      {sizeBytes ? ` · ${(sizeBytes / 1024).toFixed(1)} கி.பை.` : ''}
                    </td>
                    <td className="text-[#9E9585]">
                      {item.updatedAt || item.updated_at
                        ? new Date(item.updatedAt || item.updated_at).toLocaleString('ta-IN')
                        : '—'}
                    </td>
                    <td className="text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleSignedUrl(objectPath)}
                        className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/30 px-2 py-1 text-[10px] text-[#D4AF37] hover:bg-[#D4AF37]/10"
                      >
                        <Link2 className="h-3 w-3" /> 60வி இணைப்பு
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleDownload(objectPath, displayName)}
                        className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[10px] text-[#C9C0AE] hover:text-white"
                      >
                        <Download className="h-3 w-3" /> பதிவிறக்கு
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleDelete(objectPath)}
                        className="inline-flex items-center gap-1 rounded border border-rose-500/30 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3 w-3" /> நீக்கு
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
