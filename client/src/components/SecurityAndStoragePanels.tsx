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
      setMsg({ type: 'err', text: e.message || 'Failed to load sessions' });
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
      setMsg({ type: 'err', text: e.message || '2FA setup failed' });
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
      setMsg({ type: 'ok', text: 'Two-Factor Authentication enabled. Save your recovery codes securely.' });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Invalid TOTP verification code' });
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
      setMsg({ type: 'ok', text: 'Two-Factor Authentication disabled.' });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Failed to disable 2FA' });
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
      setMsg({ type: 'ok', text: 'Session revoked.' });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Failed to revoke session' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutAll = async () => {
    setLoading(true);
    setMsg(null);
    try {
      await apiRequest<any>('/auth/logout-all', { method: 'POST' });
      setMsg({ type: 'ok', text: 'All sessions revoked. Signing out...' });
      if (onLogout) {
        setTimeout(onLogout, 800);
      }
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Failed to revoke all sessions' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
          <ShieldCheck className="h-4 w-4" /> Account Security (TOTP 2FA & Active Sessions)
        </div>
        <button
          type="button"
          onClick={loadSessions}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-[#C9C0AE] hover:text-white"
        >
          <RefreshCw className="h-3 w-3" /> Refresh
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
            <KeyRound className="h-4 w-4 text-[#D4AF37]" /> Authenticator App (TOTP 2FA)
          </div>
          <p className="text-[11px] text-[#9E9585]">
            Protect your account with a 6-digit authenticator code and one-time recovery codes.
          </p>

          {!setupData ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleSetup2FA}
              className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16] hover:bg-[#e1be49] disabled:opacity-60"
            >
              Generate TOTP Setup Secret
            </button>
          ) : (
            <form onSubmit={handleEnable2FA} className="space-y-2.5">
              <div className="rounded-lg border border-[#D4AF37]/30 bg-[#0B1222] p-2.5 text-[11px] space-y-1">
                <div className="text-[#9E9585]">Manual Setup Key:</div>
                <div className="font-mono text-[#D4AF37] break-all select-all">{setupData.secret}</div>
                <div className="text-[#9E9585] pt-1">OTPAuth URI:</div>
                <div className="font-mono text-[10px] text-[#C9C0AE] break-all select-all">{setupData.otpauthUri}</div>
              </div>
              <div className="flex gap-2">
                <input
                  value={enableCode}
                  onChange={(e) => setEnableCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  required
                  className="flex-1 rounded-lg border border-white/10 bg-[#0B1222] px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-[#070B16] disabled:opacity-60"
                >
                  Verify & Enable
                </button>
              </div>
            </form>
          )}

          {recoveryCodes.length > 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-amber-200">
                Save these {recoveryCodes.length} one-time recovery codes now:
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
              placeholder="Current password to disable 2FA"
              className="flex-1 min-w-[180px] rounded-lg border border-white/10 bg-[#0B1222] px-3 py-1.5 text-xs text-white"
            />
            <button
              type="submit"
              disabled={loading || !disablePassword}
              className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
            >
              Disable 2FA
            </button>
          </form>
        </div>

        {/* Active Sessions */}
        <div className="rounded-xl border border-white/10 bg-[#070B16] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F7F1E3]">
              <MonitorSmartphone className="h-4 w-4 text-[#D4AF37]" /> Active Sessions ({sessions.length})
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleLogoutAll}
              className="rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/10"
            >
              Log Out All Devices
            </button>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {sessions.length === 0 ? (
              <div className="text-[11px] text-[#9E9585]">No active sessions returned.</div>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0B1222] px-3 py-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#F7F1E3]">
                      {s.deviceInfo || 'Web Session'}{' '}
                      {s.isCurrent && (
                        <span className="ml-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="text-[#9E9585] truncate">
                      IP: {s.ipAddress || '—'} · Active:{' '}
                      {s.lastActiveAt ? new Date(s.lastActiveAt).toLocaleString() : '—'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleRevokeSession(s.id)}
                    className="shrink-0 rounded border border-rose-500/30 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-500/10"
                  >
                    Revoke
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
        text: `Invitation created for ${res.invitation?.email || invEmail} (${res.invitation?.roleName || invRole}).`,
      });
      onRefresh();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Failed to send invitation' });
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
      setMsg({ type: 'ok', text: `Permission overrides updated for ${selectedUser.name}.` });
      onRefresh();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Failed to update permission overrides' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
        <UserPlus className="h-4 w-4" /> Employee Invitations, Permission Overrides & Activity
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
          placeholder="Invitee Full Name"
          required
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        />
        <input
          type="email"
          value={invEmail}
          onChange={(e) => setInvEmail(e.target.value)}
          placeholder="Invitee Email"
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
              {r}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#070B16] disabled:opacity-60"
        >
          Send Employee Invitation
        </button>
      </form>

      {/* Select Employee for Overrides & Activity */}
      <div className="pt-2 border-t border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#C9C0AE]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#D4AF37]" /> Select Employee to Manage Overrides & Activity:
          </div>
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-1.5 text-xs text-white min-w-[240px]"
          >
            <option value="">-- Choose Employee --</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role}) {u.isActive ? '' : '[Suspended]'}
              </option>
            ))}
          </select>
        </div>

        {selectedUser && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/10 bg-[#070B16] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-[#F7F1E3]">
                  Permission Overrides — {selectedUser.name}
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSaveOverrides}
                  className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-[#070B16] disabled:opacity-60"
                >
                  Save Overrides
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
                        <option value="default">Role Default</option>
                        <option value="grant">Force Grant</option>
                        <option value="deny">Force Deny</option>
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#070B16] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F7F1E3]">
                <History className="h-3.5 w-3.5 text-[#D4AF37]" /> Recent Employee Activity ({activityLogs.length})
              </div>
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 text-[11px]">
                {activityLogs.length === 0 ? (
                  <div className="text-[#9E9585]">No activity logs recorded for this user.</div>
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
                        {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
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
      setMsg({ type: 'err', text: e.message || 'Failed to load backups' });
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
      setMsg({ type: 'ok', text: `Encrypted backup created: ${res.backup?.fileName || 'snapshot'}` });
      await loadBackups();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Backup creation failed' });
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
      setMsg({ type: 'ok', text: 'Encrypted backup archive exported.' });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Encrypted export failed' });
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
          ? `Backup verified in isolated DB (${res.isolatedCustomerCount ?? 0} customers, SHA-256 ${String(res.checksumSha256 || '').slice(0, 12)}...).`
          : 'Backup integrity verification failed.',
      });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Verification failed' });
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
      setMsg({ type: 'ok', text: `Retention policy updated to keep ${retentionCount} snapshots.` });
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Failed to update retention' });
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
        text: `Restore completed (${res.restoredCustomers ?? 0} customers restored). Pre-restore safety snapshot ID: ${res.preRestoreBackupId || 'saved'}.`,
      });
      setRestoreTargetId(null);
      setRestoreConfirmText('');
      await loadBackups();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Restore failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
          <Database className="h-4 w-4" /> Encrypted Backup & Isolated Recovery Management
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={handleCreateEncrypted}
            className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16] disabled:opacity-60"
          >
            Create Encrypted Backup
          </button>
          {isOwner && (
            <button
              type="button"
              disabled={loading}
              onClick={handleExportEncrypted}
              className="rounded-lg border border-[#D4AF37]/40 px-3 py-1.5 text-xs text-[#D4AF37] hover:bg-[#D4AF37]/10 disabled:opacity-60"
            >
              Export .enc.json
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
          <span className="text-[#C9C0AE]">Snapshot Retention Count:</span>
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
            Save Retention
          </button>
        </div>
      )}

      {restoreTargetId && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-200">
            <AlertTriangle className="h-4 w-4" /> Confirm Destructive Production Restore (OWNER Only)
          </div>
          <p className="text-[11px] text-rose-100/90">
            A pre-restore backup is automatically captured before overwriting records. Type{' '}
            <span className="font-mono font-bold">RESTORE</span> to proceed.
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              value={restoreConfirmText}
              onChange={(e) => setRestoreConfirmText(e.target.value)}
              placeholder="Type RESTORE to confirm"
              className="rounded-lg border border-rose-400/40 bg-[#070B16] px-3 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              disabled={loading || restoreConfirmText !== 'RESTORE'}
              onClick={handleConfirmedRestore}
              className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              Execute Restore
            </button>
            <button
              type="button"
              onClick={() => {
                setRestoreTargetId(null);
                setRestoreConfirmText('');
              }}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#C9C0AE]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[10px] uppercase text-[#9E9585]">
            <tr>
              <th className="py-2">File</th>
              <th>Trigger</th>
              <th>Status</th>
              <th>Size</th>
              <th>Created</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {backups.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-4 text-center text-[#9E9585]">
                  No encrypted backups recorded yet.
                </td>
              </tr>
            ) : (
              backups.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 font-mono text-[11px] text-[#F7F1E3]">
                    {b.fileName}
                    {b.checksumSha256 && (
                      <div className="text-[10px] text-[#9E9585]">SHA256: {String(b.checksumSha256).slice(0, 14)}...</div>
                    )}
                  </td>
                  <td className="text-[#C9C0AE]">{b.triggerType || 'MANUAL'}</td>
                  <td>
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                      {b.status}
                    </span>
                  </td>
                  <td className="text-[#C9C0AE]">{b.sizeBytes ? `${(b.sizeBytes / 1024).toFixed(1)} KB` : '—'}</td>
                  <td className="text-[#9E9585]">{b.createdAt ? new Date(b.createdAt).toLocaleString() : '—'}</td>
                  <td className="text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleVerify(b.id)}
                      className="inline-flex items-center gap-1 rounded border border-emerald-500/30 px-2 py-1 text-[10px] text-emerald-300 hover:bg-emerald-500/10"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Verify
                    </button>
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => downloadWithAuth(`/admin/backups/${b.id}/download`, b.fileName)}
                          className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[10px] text-[#C9C0AE] hover:text-white"
                        >
                          <Download className="h-3 w-3" /> Download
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
                          <RotateCcw className="h-3 w-3" /> Restore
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
      setMsg({ type: 'err', text: e.message || 'Failed to load licenses' });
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
      setMsg({ type: 'ok', text: `License issued (${planType}).` });
      await loadLicenses();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'License issuance failed' });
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
      setMsg({ type: 'ok', text: 'License renewed by 30 days.' });
      await loadLicenses();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Renewal failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (id: string) => {
    setLoading(true);
    try {
      await apiRequest<any>(`/admin/licenses/${id}/revoke`, { method: 'POST' });
      setMsg({ type: 'ok', text: 'License revoked.' });
      await loadLicenses();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Revocation failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
        <Award className="h-4 w-4" /> Licensing & Device Activation Control (OWNER)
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
          <div className="text-amber-200 font-semibold">New License Key (shown once):</div>
          <div className="font-mono text-[#F7F1E3] mt-1 select-all">{issuedKey}</div>
        </div>
      )}

      <form onSubmit={handleIssue} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        <select
          value={planType}
          onChange={(e) => setPlanType(e.target.value as any)}
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        >
          <option value="TRIAL">TRIAL</option>
          <option value="MONTHLY">MONTHLY</option>
          <option value="YEARLY">YEARLY</option>
        </select>
        <input
          type="number"
          min={1}
          max={50}
          value={maxDevices}
          onChange={(e) => setMaxDevices(Number(e.target.value))}
          placeholder="Max Devices"
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        />
        <input
          type="number"
          min={1}
          max={90}
          value={offlineGraceDays}
          onChange={(e) => setOfflineGraceDays(Number(e.target.value))}
          placeholder="Offline Grace Days"
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        />
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (optional)"
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#070B16] disabled:opacity-60"
        >
          Issue License
        </button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-white/10 text-[10px] uppercase text-[#9E9585]">
            <tr>
              <th className="py-2">Key Prefix</th>
              <th>Plan</th>
              <th>Status</th>
              <th>Devices</th>
              <th>Expires</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {licenses.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-4 text-center text-[#9E9585]">
                  No licenses issued yet.
                </td>
              </tr>
            ) : (
              licenses.map((lic) => (
                <tr key={lic.id}>
                  <td className="py-2 font-mono text-[#F7F1E3]">{lic.keyPrefix || lic.id.slice(0, 8)}</td>
                  <td className="text-[#C9C0AE]">{lic.planType}</td>
                  <td>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        lic.status === 'ACTIVE'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {lic.status}
                    </span>
                  </td>
                  <td className="text-[#C9C0AE]">
                    {Array.isArray(lic.activations) ? lic.activations.length : 0} / {lic.maxDevices}
                  </td>
                  <td className="text-[#9E9585]">
                    {lic.expiresAt ? new Date(lic.expiresAt).toLocaleDateString() : '—'}
                  </td>
                  <td className="text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleRenew(lic.id)}
                      className="rounded border border-emerald-500/30 px-2 py-1 text-[10px] text-emerald-300 hover:bg-emerald-500/10"
                    >
                      +30d Renew
                    </button>
                    <button
                      type="button"
                      disabled={loading || lic.status === 'REVOKED'}
                      onClick={() => handleRevoke(lic.id)}
                      className="rounded border border-rose-500/30 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-500/10 disabled:opacity-40"
                    >
                      Revoke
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
      setMsg({ type: 'err', text: e.message || 'Failed to list storage objects' });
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
      setMsg({ type: 'ok', text: 'All 4 private Supabase buckets verified/created.' });
      await loadStatus();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Bucket ensure failed' });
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
        reader.onerror = () => reject(new Error('Failed to read file'));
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
      setMsg({ type: 'ok', text: `Uploaded securely to ${res.bucket}/${res.objectPath}` });
      await loadMetadata();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Upload failed' });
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
      setMsg({ type: 'err', text: e.message || 'Failed to generate signed URL' });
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
      setMsg({ type: 'err', text: e.message || 'Authorized download failed' });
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
      setMsg({ type: 'ok', text: `Deleted ${objectPath}` });
      await loadMetadata();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message || 'Delete failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
          <HardDrive className="h-4 w-4" /> Supabase Private Storage Vault
          {status && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] ${
                status.configured ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-200'
              }`}
            >
              {status.configured ? 'Connected (Private)' : 'Not Configured'}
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
            Ensure 4 Private Buckets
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
              {b}
            </option>
          ))}
        </select>

        <select
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          className="rounded-lg border border-white/10 bg-[#070B16] px-3 py-2 text-xs text-white"
        >
          <option value="">All / Shared Prefix</option>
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
          <Upload className="h-3.5 w-3.5" /> Upload to Private Bucket
        </button>
      </form>

      {signedPreview && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs space-y-1">
          <div className="font-semibold text-emerald-200">
            Short-Lived Signed URL (expires in {signedPreview.expiresInSeconds}s):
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
              <th className="py-2">Object Path</th>
              <th>Type / Size</th>
              <th>Updated</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {items.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-4 text-center text-[#9E9585]">
                  No objects found in {bucket}
                  {customerId ? ' for this customer' : ''}.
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
                      {sizeBytes ? ` · ${(sizeBytes / 1024).toFixed(1)} KB` : ''}
                    </td>
                    <td className="text-[#9E9585]">
                      {item.updatedAt || item.updated_at
                        ? new Date(item.updatedAt || item.updated_at).toLocaleString()
                        : '—'}
                    </td>
                    <td className="text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleSignedUrl(objectPath)}
                        className="inline-flex items-center gap-1 rounded border border-[#D4AF37]/30 px-2 py-1 text-[10px] text-[#D4AF37] hover:bg-[#D4AF37]/10"
                      >
                        <Link2 className="h-3 w-3" /> 60s URL
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleDownload(objectPath, displayName)}
                        className="inline-flex items-center gap-1 rounded border border-white/15 px-2 py-1 text-[10px] text-[#C9C0AE] hover:text-white"
                      >
                        <Download className="h-3 w-3" /> Download
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleDelete(objectPath)}
                        className="inline-flex items-center gap-1 rounded border border-rose-500/30 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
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
