import React, { useEffect, useState } from 'react';
import { Download, Plus, Search, Trash2, Edit2, Database, ShieldCheck } from 'lucide-react';
import { getT } from '../i18n/translations';
import { toTamilRole, toTamilUserName } from '../i18n/tamilLabels';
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
    if (!window.confirm(`"${name}" வாடிக்கையாளரையும் தொடர்புடைய சாதகங்களையும் நீக்கவா?`)) return;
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
            placeholder="பெயர், தொலைபேசி, மின்னஞ்சல் தேடுக..."
            className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]"
          />
          <button onClick={() => load(q)} className="flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16]">
            <Search className="h-3.5 w-3.5" /> {t.customers.searchBtn}
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
        <div className="mb-3 text-xs font-semibold text-[#D4AF37]">{editingId ? t.customers.editTitle : t.customers.addTitle}</div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="முழுப் பெயர்" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]">
            <option value="Male">ஆண்</option><option value="Female">பெண்</option><option value="Other">மற்றவை</option>
          </select>
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="தொலைபேசி" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="மின்னஞ்சல்" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="குறிச்சொற்கள் (காற்புள்ளியால் பிரித்து)" className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <button type="submit" className="flex items-center justify-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16]">
            <Plus className="h-3.5 w-3.5" /> {editingId ? t.common.update : t.customers.saveBtn}
          </button>
        </div>
        {error && <div className="mt-2 text-xs text-red-400">{error}</div>}
      </form>

      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
              <th className="py-2">பெயர்</th><th className="py-2">தொடர்பு</th><th className="py-2">சாதகங்கள்</th><th className="py-2">ஆவணங்கள்</th><th className="py-2">குறிச்சொற்கள்</th><th className="py-2">செயல்கள்</th>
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
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="அறிக்கை தலைப்பு தேடுக..." className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
          <button onClick={load} className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#070B16]">{t.customers.searchBtn}</button>
        </div>
      </div>

      <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#D4AF37]/20 text-[#D4AF37]">
              <th className="py-2">தலைப்பு</th><th className="py-2">வகை</th><th className="py-2">மொழி</th><th className="py-2">அளவு</th><th className="py-2">உருவாக்கப்பட்ட நேரம்</th><th className="py-2">பதிவிறக்கம்</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/10">
            {reports.map((r) => (
              <tr key={r.id}>
                <td className="py-2.5 font-semibold text-[#FBF8F1]">{r.title}</td>
                <td className="py-2.5">{r.reportType}</td>
                <td className="py-2.5">{r.language === 'ta' ? 'தமிழ்' : r.language}</td>
                <td className="py-2.5">{Math.round(r.fileSizeBytes / 1024)} கி.பை.</td>
                <td className="py-2.5 text-[#C9C0AE]">{new Date(r.createdAt).toLocaleString('ta-IN')}</td>
                <td className="py-2.5">
                  <button type="button" onClick={() => openProtectedPdf(r.storagePath)} className="inline-flex items-center gap-1 rounded bg-[#D4AF37]/20 px-2.5 py-1 text-[#D4AF37] hover:bg-[#D4AF37]/30">
                    <Download className="h-3 w-3" /> {t.reports.openReprint}
                  </button>
                </td>
              </tr>
            ))}
            {reports.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-[#C9C0AE]">{t.reports.empty}</td></tr>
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
  const canManageSitting = isOwner || user.permissions?.includes('settings:manage');
  const [sittingCurrPwd, setSittingCurrPwd] = useState('');
  const [sittingNewPwd, setSittingNewPwd] = useState('');
  const [sittingPwdMsg, setSittingPwdMsg] = useState('');

  const handleChangeSittingPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSittingPwdMsg('');
    try {
      const res = await apiRequest<{ message?: string }>('/sitting/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword: sittingCurrPwd, newPassword: sittingNewPwd }),
      });
      setSittingCurrPwd('');
      setSittingNewPwd('');
      setSittingPwdMsg(res.message || 'சிட்டிங் கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது.');
    } catch (err: any) {
      setSittingPwdMsg(err?.message || 'சிட்டிங் கடவுச்சொல்லை மாற்ற முடியவில்லை.');
    }
  };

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
      setMsg(nextActive ? 'பணியாளர் கணக்கு மீண்டும் செயல்படுத்தப்பட்டது.' : 'பணியாளர் இடைநீக்கம் செய்யப்பட்டு செயலில் இருந்த அமர்வுகள் ரத்து செய்யப்பட்டன.');
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleRevokeSessions = async (targetId: string) => {
    try {
      const res = await apiRequest<{ revokedCount: number }>(`/admin/users/${targetId}/revoke-sessions`, { method: 'POST' });
      setMsg(`${res.revokedCount} செயலில் இருந்த அமர்வு(கள்) ரத்து செய்யப்பட்டன.`);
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
          ? `இணைப்பு வெற்றிகரமாகச் சரிபார்க்கப்பட்டது.`
          : `இணைப்புப் பிழை: ${res.testResult?.error || res.testResult?.status}`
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
      setMsg('புதிய பயனர் கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது.');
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
    setMsg('முழு அமைப்பு காப்புப் பிரதி பதிவிறக்கப்பட்டது.');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
        <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">{t.settings.title}</h1>
        <p className="text-xs text-[#C9C0AE]">{t.settings.signedInAs}: {toTamilUserName(user.name, user.role)} ({toTamilRole(user.role)})</p>
      </div>

      {msg && <div className="rounded-lg border border-[#D4AF37]/40 bg-[#121B31] p-3 text-xs text-[#D4AF37]">{msg}</div>}

      {isOwner && integrations && (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5 space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#D4AF37]">
            வெளிப்புறச் சேவை இணைப்பு அமைப்புகள் (உரிமையாளர் மட்டும்)
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { key: 'prokerala', label: 'புரோகேரளா ஜோதிட சேவை', role: 'வெளிப்புற ஒப்பீடு மற்றும் சரிபார்ப்பு' },
              { key: 'gemini', label: 'கூகுள் ஜெமினி செயற்கை நுண்ணறிவு', role: 'முதன்மை ஜோதிட உதவியாளர்' },
              { key: 'openai', label: 'ஓபன்ஏஐ சேவை', role: 'விருப்ப மாற்று உதவியாளர்' },
            ].map((item) => {
              const st = integrations[item.key];
              if (!st) return null;
              const statusTa =
                st.status === 'CONNECTED'
                  ? 'இணைக்கப்பட்டது'
                  : st.status === 'NOT_CONFIGURED'
                  ? 'கட்டமைக்கப்படவில்லை'
                  : st.status === 'DISABLED'
                  ? 'நிறுத்தப்பட்டது'
                  : 'பிழை';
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
                      {statusTa}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#C9C0AE]">
                    கட்டமைப்பு: <strong>{st.configured ? 'உள்ளது (சூழல் மாறி)' : 'இல்லை'}</strong>
                  </div>
                  {st.lastSuccessfulTestAt && (
                    <div className="text-[10px] text-emerald-300">
                      கடைசி சோதனை: {new Date(st.lastSuccessfulTestAt).toLocaleString('ta-IN')}
                    </div>
                  )}
                  {st.creditUsage && <div className="text-[10px] text-[#D4AF37]">பயன்பாடு: {st.creditUsage}</div>}
                  {st.lastError && <div className="text-[10px] text-rose-300">பிழை: {st.lastError}</div>}
                  <div className="flex items-center justify-between pt-2 border-t border-[#D4AF37]/15">
                    <button
                      type="button"
                      onClick={() => handleToggleIntegration(item.key, !st.enabled)}
                      className="rounded border border-[#D4AF37]/30 px-2.5 py-1 text-[11px] text-[#EAE2D0]"
                    >
                      {st.enabled ? 'நிறுத்து' : 'இயக்கு'}
                    </button>
                    <button
                      type="button"
                      disabled={testingProvider === item.key}
                      onClick={() => handleTestIntegration(item.key)}
                      className="rounded bg-[#D4AF37] px-2.5 py-1 text-[11px] font-semibold text-[#070B16] disabled:opacity-50"
                    >
                      {testingProvider === item.key ? 'சோதிக்கப்படுகிறது...' : 'இணைப்பைச் சோதி'}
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
              <ShieldCheck className="h-4 w-4" /> {t.settings.createUserTitle}
            </div>
            <input required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} placeholder="முழுப் பெயர்" className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
            <input required type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} placeholder="மின்னஞ்சல்" className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
            <input required type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="கடவுச்சொல் (குறைந்தது 12 எழுத்துகள்)" className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]" />
            <select value={newUser.roleName} onChange={(e) => setNewUser({ ...newUser, roleName: e.target.value })} className="w-full rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-1.5 text-xs text-[#FBF8F1]">
              <option value="OPERATOR">{toTamilRole('OPERATOR')}</option>
              <option value="VIEWER">{toTamilRole('VIEWER')}</option>
              <option value="ACCOUNTANT">{toTamilRole('ACCOUNTANT')}</option>
              <option value="ASTROLOGER">{toTamilRole('ASTROLOGER')}</option>
              <option value="SENIOR_ASTROLOGER">{toTamilRole('SENIOR_ASTROLOGER')}</option>
              <option value="ADMIN">{toTamilRole('ADMIN')}</option>
              <option value="SUPER_ADMIN">{toTamilRole('SUPER_ADMIN')}</option>
              <option value="OWNER">{toTamilRole('OWNER')}</option>
            </select>
            <button type="submit" className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">{t.settings.createUserBtn}</button>
          </form>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF37]">
              <Database className="h-4 w-4" /> {t.settings.backupTitle}
            </div>
            <p className="text-xs text-[#C9C0AE]">வாடிக்கையாளர்கள், சாதகங்கள், திருமணப் பொருத்தம், அறிக்கைகள் மற்றும் அமைப்புகளின் முழு காப்புப் பிரதியைப் பதிவிறக்கவும்.</p>
            <button onClick={handleBackup} className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]">
              {t.settings.backupBtn}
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

      {canManageSitting && (
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5 space-y-3">
          <div className="text-xs font-semibold text-[#D4AF37]">சிட்டிங் பாதுகாப்புக் கடவுச்சொல் மாற்றம் (நிர்வாகி)</div>
          {sittingPwdMsg && (
            <div className="rounded-lg border border-[#D4AF37]/30 bg-[#121B31] p-2.5 text-xs text-[#EAE2D0]">
              {sittingPwdMsg}
            </div>
          )}
          <form onSubmit={handleChangeSittingPassword} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="password"
              required
              value={sittingCurrPwd}
              onChange={(e) => setSittingCurrPwd(e.target.value)}
              placeholder="தற்போதைய சிட்டிங் கடவுச்சொல்"
              className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]"
            />
            <input
              type="password"
              required
              minLength={4}
              value={sittingNewPwd}
              onChange={(e) => setSittingNewPwd(e.target.value)}
              placeholder="புதிய சிட்டிங் கடவுச்சொல்"
              className="rounded-lg border border-[#D4AF37]/25 bg-[#070B16] px-3 py-2 text-xs text-[#FBF8F1]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#070B16]"
            >
              கடவுச்சொல்லை மாற்றுக
            </button>
          </form>
        </div>
      )}

      {isAdmin && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
            <h2 className="mb-3 text-xs font-semibold text-[#D4AF37]">{t.settings.usersTitle}</h2>
            <div className="space-y-2 text-xs">
              {users.map((u) => (
                <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#070B16] p-2.5">
                  <div>
                    <div className="font-semibold">{u.name} {!u.isActive && <span className="text-rose-400">(இடைநீக்கம்)</span>}</div>
                    <div className="text-[#C9C0AE]">{u.email}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-[#D4AF37]/20 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37]">{toTamilRole(u.role)}</span>
                    {canManageEmployees && u.id !== user.id && (
                      <>
                        <button type="button" onClick={() => handleToggleSuspend(u.id, !u.isActive)} className="rounded border border-[#D4AF37]/25 px-2 py-0.5 text-[10px] text-[#EAE2D0]">
                          {u.isActive ? 'இடைநீக்கு' : 'மீண்டும் இயக்கு'}
                        </button>
                        <button type="button" onClick={() => handleRevokeSessions(u.id)} className="rounded border border-rose-500/30 px-2 py-0.5 text-[10px] text-rose-300">
                          அமர்வுகளை ரத்து செய்
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#D4AF37]/25 bg-[#0B1222] p-5">
            <h2 className="mb-3 text-xs font-semibold text-[#D4AF37]">{t.settings.auditTitle}</h2>
            <div className="max-h-64 space-y-1.5 overflow-y-auto text-xs">
              {logs.map((l) => (
                <div key={l.id} className="rounded bg-[#070B16] p-2">
                  <span className="font-semibold text-[#D4AF37]">{l.action}</span> • {l.details} <span className="text-[#C9C0AE]">({new Date(l.createdAt).toLocaleString('ta-IN')})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
