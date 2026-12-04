import React, { useEffect, useState } from 'react';
import { Download, Plus, Search, Trash2, Edit2, Database, ShieldCheck } from 'lucide-react';
import { getT } from '../i18n/translations';
import { apiRequest, openProtectedPdf } from '../services/api';
import { AppLanguage, UserProfile } from '../types/astro';
import {
  AccountSecurityPanel,
  CustomerOption,
  EmployeeGovernancePanel,
  EncryptedBackupPanel,
  LicenseManagementPanel,
  PermissionDef,
  SupabaseStoragePanel,
} from '../components/SecurityAndStoragePanels';

export const CustomersPage: React.FC<{ initialSearch?: string; language?: AppLanguage }> = ({ initialSearch = '', language = 'en' }) => {
  const t = getT(language);
  const [customers, setCustomers] = useState<any[]>([]);
  const [q, setQ] = useState(initialSearch);
  const [form, setForm] = useState({ fullName: '', gender: 'Male', phone: '', email: '', notes: '', tags: 'Regular' });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = async (query = q) => {
    const res = await apiRequest<{ customers: any[] }>(`/customers?q=${encodeURIComponent(query)}`);
    setCustomers(res.customers);
  };

  useEffect(() => {
    load(initialSearch);
  }, [initialSearch]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        fullName: form.fullName,
        gender: form.gender,
        phone: form.phone,
        email: form.email,
        notes: form.notes,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      if (editingId) {
        await apiRequest(`/customers/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiRequest('/customers', { method: 'POST', body: JSON.stringify(payload) });
      }
      setForm({ fullName: '', gender: 'Male', phone: '', email: '', notes: '', tags: 'Regular' });
      setEditingId(null);
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete customer "${name}" and all associated horoscopes?`)) return;
    await apiRequest(`/customers/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <div>
          <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">{t.customers.title}</h1>
          <p className="text-xs text-[#C9C0AE]">{t.customers.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, phone, email..."
            className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
          />
          <button onClick={() => load(q)} className="flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16]">
            <Search className="h-3.5 w-3.5" /> Search
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
        <div className="mb-3 text-xs font-semibold text-[#D4AF37]">{editingId ? 'Edit Customer' : 'Add New Customer'}</div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full Name" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]">
            <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
          </select>
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="Tags (comma-separated)" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <button type="submit" className="flex items-center justify-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16]">
            <Plus className="h-3.5 w-3.5" /> {editingId ? 'Update' : 'Save Customer'}
          </button>
        </div>
        {error && <div className="mt-2 text-xs text-red-400">{error}</div>}
      </form>

      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
              <th className="py-2">Name</th><th className="py-2">Contact</th><th className="py-2">Charts</th><th className="py-2">PDFs</th><th className="py-2">Tags</th><th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/10">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="py-2.5 font-semibold text-[#FBF8F1]">{c.fullName}</td>
                <td className="py-2.5 text-[#C9C0AE]">{c.phone || '—'} • {c.email || '—'}</td>
                <td className="py-2.5">{c.charts?.length || 0}</td>
                <td className="py-2.5">{c.pdfReports?.length || 0}</td>
                <td className="py-2.5">{(c.tags || []).join(', ')}</td>
                <td className="py-2.5 flex gap-2">
                  <button
                    onClick={() => {
                      setEditingId(c.id);
                      setForm({ fullName: c.fullName, gender: c.gender || 'Male', phone: c.phone || '', email: c.email || '', notes: c.notes || '', tags: (c.tags || []).join(', ') });
                    }}
                    className="text-[#D4AF37] hover:underline"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => handleDelete(c.id, c.fullName)} className="text-rose-400 hover:underline">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ReportsPage: React.FC<{ language?: AppLanguage }> = ({ language = 'en' }) => {
  const t = getT(language);
  const [reports, setReports] = useState<any[]>([]);
  const [q, setQ] = useState('');

  const load = async () => {
    const res = await apiRequest<{ reports: any[] }>(`/reports?q=${encodeURIComponent(q)}`);
    setReports(res.reports);
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <div>
          <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">{t.reports.title}</h1>
          <p className="text-xs text-[#C9C0AE]">{t.reports.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search report title..." className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <button onClick={load} className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16]">Search</button>
        </div>
      </div>

      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
              <th className="py-2">Title</th><th className="py-2">Type</th><th className="py-2">Language</th><th className="py-2">Size</th><th className="py-2">Generated</th><th className="py-2">Download</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/10">
            {reports.map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 font-semibold text-[#FBF8F1]">{r.title}</td>
                <td className="py-2.5">{r.reportType}</td>
                <td className="py-2.5 uppercase">{r.language}</td>
                <td className="py-2.5">{Math.round(r.fileSizeBytes / 1024)} KB</td>
                <td className="py-2.5 text-[#C9C0AE]">{new Date(r.createdAt).toLocaleString()}</td>
                <td className="py-2.5">
                  <button type="button" onClick={() => openProtectedPdf(r.storagePath)} className="inline-flex items-center gap-1 rounded bg-[#D4AF37]/20 px-2.5 py-1 text-[#D4AF37] hover:bg-[#D4AF37]/30">
                    <Download className="h-3 w-3" /> Open / Reprint
                  </button>
                </td>
              </tr>
            ))}
            {reports.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-[#C9C0AE]">No PDF reports generated yet. Export a PDF from Panchangam, Jathagam, or Marriage Matching.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SettingsPage: React.FC<{ user: UserProfile; language?: AppLanguage }> = ({ user, language = 'en' }) => {
  const t = getT(language);
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<string[]>([]);
  const [permissionsList, setPermissionsList] = useState<PermissionDef[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [integrations, setIntegrations] = useState<Record<string, any> | null>(null);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', roleName: 'OPERATOR' });
  const [msg, setMsg] = useState('');

  const isOwner = user.role === 'OWNER';
  const canManageEmployees = isOwner || user.permissions?.includes('employees:manage');
  const canManageBackup = isOwner || user.permissions?.includes('backup:manage');
  const canAccessStorage =
    isOwner ||
    user.permissions?.includes('settings:manage') ||
    user.permissions?.includes('customers:read') ||
    user.permissions?.includes('reports:read');
  const isAdmin = isOwner || user.permissions?.includes('audit:read') || canManageEmployees;

  const refreshUsers = () => {
    if (!canManageEmployees) return;
    apiRequest<{ users: any[]; roles?: string[]; permissions?: PermissionDef[] }>('/admin/users')
      .then((r) => {
        setUsers(r.users || []);
        if (r.roles) setRoles(r.roles);
        if (r.permissions) setPermissionsList(r.permissions);
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshUsers();
    if (isAdmin) {
      apiRequest<{ logs: any[] }>('/admin/audit-logs').then((r) => setLogs(r.logs)).catch(() => {});
    }
    if (isOwner) {
      apiRequest<{ integrations: Record<string, any> }>('/admin/integrations')
        .then((r) => setIntegrations(r.integrations))
        .catch(() => {});
    }
    if (canAccessStorage) {
      apiRequest<{ customers: any[] }>('/customers?q=')
        .then((r) =>
          setCustomers(
            (r.customers || []).map((c: any) => ({
              id: c.id,
              name: c.fullName || c.name || 'Customer',
              phone: c.phone,
            })),
          ),
        )
        .catch(() => {});
    }
  }, [isAdmin, isOwner, canManageEmployees, canAccessStorage]);

  const handleToggleSuspend = async (targetId: string, nextActive: boolean) => {
    try {
      await apiRequest(`/admin/users/${targetId}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: nextActive }),
      });
      const r = await apiRequest<{ users: any[] }>('/admin/users');
      setUsers(r.users);
      setMsg(nextActive ? 'Employee reactivated.' : 'Employee suspended and active sessions revoked.');
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleRevokeSessions = async (targetId: string) => {
    try {
      const res = await apiRequest<{ revokedCount: number }>(`/admin/users/${targetId}/revoke-sessions`, { method: 'POST' });
      setMsg(`Revoked ${res.revokedCount} active session(s).`);
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleToggleIntegration = async (provider: string, enabled: boolean) => {
    try {
      const res = await apiRequest<{ integrations: Record<string, any> }>(`/admin/integrations/${provider}/toggle`, {
        method: 'PUT',
        body: JSON.stringify({ enabled }),
      });
      setIntegrations(res.integrations);
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleTestIntegration = async (provider: string) => {
    setTestingProvider(provider);
    setMsg('');
    try {
      const res = await apiRequest<{ testResult: any; integrations: Record<string, any> }>(`/admin/integrations/${provider}/test`, {
        method: 'POST',
      });
      setIntegrations(res.integrations);
      setMsg(
        res.testResult?.connected
          ? `${provider.toUpperCase()} connection verified.`
          : `${provider.toUpperCase()}: ${res.testResult?.error || res.testResult?.status}`
      );
    } catch (err: any) {
      setMsg(err.message);
    } finally {
      setTestingProvider(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/users', { method: 'POST', body: JSON.stringify(newUser) });
      setMsg('Operator/User created successfully.');
      setNewUser({ name: '', email: '', password: '', roleName: 'OPERATOR' });
      const r = await apiRequest<{ users: any[] }>('/admin/users');
      setUsers(r.users);
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleBackup = async () => {
    const data = await apiRequest('/admin/backup', { method: 'POST' });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vakya_astro_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setMsg('Full system backup downloaded.');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">{t.settings.title}</h1>
        <p className="text-xs text-[#C9C0AE]">{t.settings.signedInAs}: {user.name} ({user.role})</p>
      </div>

      {msg && <div className="rounded-lg border border-[#D4AF37]/40 bg-[#121B31] p-3 text-xs text-[#D4AF37]">{msg}</div>}

      {isOwner && integrations && (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5 space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            API Integration Settings (Owner Only • Credentials Stored in Backend .env)
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { key: 'prokerala', label: 'Prokerala Astrology API v2', role: 'External Reference & Validation' },
              { key: 'gemini', label: 'Google Gemini AI', role: 'Primary AI Astrology Assistant' },
              { key: 'openai', label: 'OpenAI API', role: 'Optional Controlled Fallback' },
            ].map((item) => {
              const st = integrations[item.key];
              if (!st) return null;
              return (
                <div key={item.key} className="rounded-xl border border-[#D4AF37]/20 bg-[#070B16] p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[#FBF8F1]">{item.label}</div>
                      <div className="text-[10px] text-[#C9C0AE]">{item.role}</div>
                    </div>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        st.status === 'CONNECTED'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : st.status === 'NOT_CONFIGURED' || st.status === 'DISABLED'
                          ? 'bg-slate-700 text-slate-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {st.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#C9C0AE]">
                    Configured: <strong>{st.configured ? 'Yes (Env)' : 'NOT CONFIGURED'}</strong>
                  </div>
                  {st.lastSuccessfulTestAt && (
                    <div className="text-[10px] text-emerald-300">
                      Last Test: {new Date(st.lastSuccessfulTestAt).toLocaleString()}
                    </div>
                  )}
                  {st.creditUsage && <div className="text-[10px] text-[#D4AF37]">Credits: {st.creditUsage}</div>}
                  {st.lastError && <div className="text-[10px] text-rose-300">Error: {st.lastError}</div>}
                  <div className="flex items-center justify-between pt-2 border-t border-[#D4AF37]/15">
                    <button
                      type="button"
                      onClick={() => handleToggleIntegration(item.key, !st.enabled)}
                      className="rounded border border-[#D4AF37]/30 px-2.5 py-1 text-[11px] text-[#EAE2D0]"
                    >
                      {st.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      disabled={testingProvider === item.key}
                      onClick={() => handleTestIntegration(item.key)}
                      className="rounded bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold text-[#070B16] disabled:opacity-50"
                    >
                      {testingProvider === item.key ? 'Testing...' : 'Test Connection'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isOwner && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form onSubmit={handleCreateUser} className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
              <ShieldCheck className="h-4 w-4" /> Create Operator / Administrator
            </div>
            <input required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} placeholder="Full Name" className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
            <input required type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} placeholder="Email" className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
            <input required type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="Password (min 12 chars, upper/lower/digit/symbol)" className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
            <select value={newUser.roleName} onChange={(e) => setNewUser({ ...newUser, roleName: e.target.value })} className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]">
              <option value="OPERATOR">OPERATOR</option>
              <option value="VIEWER">VIEWER</option>
              <option value="ACCOUNTANT">ACCOUNTANT</option>
              <option value="ASTROLOGER">ASTROLOGER</option>
              <option value="SENIOR_ASTROLOGER">SENIOR_ASTROLOGER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="OWNER">OWNER</option>
            </select>
            <button type="submit" className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">Create Account</button>
          </form>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
              <Database className="h-4 w-4" /> Database Backup & Restore
            </div>
            <p className="text-xs text-[#C9C0AE]">Export a complete JSON snapshot of Customers, Horoscopes, Marriage Reports, PDFs, and Settings.</p>
            <button onClick={handleBackup} className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">
              Download Full Backup
            </button>
          </div>
        </div>
      )}

      <AccountSecurityPanel
        onLogout={() => {
          localStorage.removeItem('vakya_token');
          window.location.reload();
        }}
      />

      {canManageEmployees && (
        <EmployeeGovernancePanel
          users={users}
          roles={
            roles.length > 0
              ? roles
              : [
                  'OWNER',
                  'ADMIN',
                  'SENIOR_ASTROLOGER',
                  'ASTROLOGER',
                  'OPERATOR',
                  'SUPPORT',
                  'AUDIT',
                  'VIEWER',
                ]
          }
          permissions={permissionsList}
          onRefresh={refreshUsers}
        />
      )}

      {canManageBackup && <EncryptedBackupPanel isOwner={isOwner} />}

      {isOwner && <LicenseManagementPanel />}

      {canAccessStorage && <SupabaseStoragePanel isOwner={isOwner} customers={customers} />}

      {isAdmin && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
            <h2 className="mb-3 text-xs font-semibold text-[#D4AF37]">Users & Roles</h2>
            <div className="space-y-2 text-xs">
              {users.map((u) => (
                <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#070B16] p-2.5">
                  <div>
                    <div className="font-semibold">{u.name} {!u.isActive && <span className="text-rose-400">(Suspended)</span>}</div>
                    <div className="text-[#C9C0AE]">{u.email}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-[#D4AF37]/20 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37]">{u.role}</span>
                    {canManageEmployees && u.id !== user.id && (
                      <>
                        <button type="button" onClick={() => handleToggleSuspend(u.id, !u.isActive)} className="rounded border border-[#D4AF37]/25 px-2 py-0.5 text-[10px] text-[#EAE2D0]">
                          {u.isActive ? 'Suspend' : 'Reactivate'}
                        </button>
                        <button type="button" onClick={() => handleRevokeSessions(u.id)} className="rounded border border-rose-500/30 px-2 py-0.5 text-[10px] text-rose-300">
                          Revoke Sessions
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
            <h2 className="mb-3 text-xs font-semibold text-[#D4AF37]">Recent Audit Activity</h2>
            <div className="max-h-64 space-y-1.5 overflow-y-auto text-xs">
              {logs.map((l) => (
                <div key={l.id} className="rounded bg-[#070B16] p-2">
                  <span className="font-semibold text-[#D4AF37]">{l.action}</span> • {l.details} <span className="text-[#C9C0AE]">({new Date(l.createdAt).toLocaleString()})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
