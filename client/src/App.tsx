import React, { useEffect, useState } from 'react';
import { AiChatWidget } from './components/AiChatWidget';
import { LayoutShell } from './components/LayoutShell';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { DashboardPage } from './pages/DashboardPage';
import { JathagamPage } from './pages/JathagamPage';
import { CustomersPage, ReportsPage, SettingsPage } from './pages/ManagementPages';
import { MarriagePage } from './pages/MarriagePage';
import {
  AshtakavargaPage,
  DashaBhuktiPage,
  MuhurthamPage,
  NumerologyPage,
  PrasannamPage,
  TransitPage,
  VastuPage,
  YogaDoshaPage,
} from './pages/OperationsPages';
import { LoginPage } from './pages/LoginPage';
import { PanchangamPage } from './pages/PanchangamPage';
import { PredictionsPage } from './pages/PredictionsPage';
import { apiRequest, getToken, openProtectedPdf, setToken } from './services/api';
import {
  AppLanguage,
  CalculationMethod,
  JathagamData,
  LocationPreset,
  ModuleKey,
  PanchangamData,
  UserProfile,
} from './types/astro';

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [language, setLanguage] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem('vakya_astro_lang');
    return saved === 'ta' || saved === 'en' || saved === 'tanglish' ? saved : 'en';
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [voiceOpen, setVoiceOpen] = useState(false);

  const [locations, setLocations] = useState<LocationPreset[]>([]);
  const [panchangam, setPanchangam] = useState<PanchangamData | null>(null);
  const [recentCustomers, setRecentCustomers] = useState<any[]>([]);
  const [recentCharts, setRecentCharts] = useState<any[]>([]);
  const [activeChart, setActiveChart] = useState<JathagamData | null>(null);
  const [activeChartId, setActiveChartId] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiRequest<{ user: UserProfile }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        const pref = res.user.languagePref;
        if (pref === 'ta' || pref === 'en' || pref === 'tanglish') {
          setLanguage(pref);
          localStorage.setItem('vakya_astro_lang', pref);
        }
      })
      .catch(() => setToken(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLanguageChange = (lang: AppLanguage) => {
    setLanguage(lang);
    localStorage.setItem('vakya_astro_lang', lang);
    if (user) {
      apiRequest('/auth/language', {
        method: 'PUT',
        body: JSON.stringify({ languagePref: lang }),
      }).catch(() => {});
    }
  };

  const loadPanchangam = async (
    date = new Date().toISOString().slice(0, 10),
    loc: LocationPreset = { name: 'Chennai, India', latitude: 13.0827, longitude: 80.2707, timezone: 'Asia/Kolkata' },
    method: CalculationMethod = 'VAKYA'
  ) => {
    const data = await apiRequest<PanchangamData>('/panchangam/daily', {
      method: 'POST',
      body: JSON.stringify({
        date,
        locationName: loc.name,
        latitude: loc.latitude,
        longitude: loc.longitude,
        timezone: loc.timezone,
        method,
      }),
    });
    setPanchangam(data);
  };

  useEffect(() => {
    if (!user) return;
    apiRequest<{ locations: LocationPreset[] }>('/locations').then((r) => setLocations(r.locations)).catch(() => {});
    loadPanchangam();
    apiRequest<{ customers: any[] }>('/customers').then((r) => setRecentCustomers(r.customers)).catch(() => {});
    apiRequest<{ charts: any[] }>('/jathagam/recent')
      .then((r) => {
        setRecentCharts(r.charts);
        if (r.charts.length > 0 && !activeChart) {
          setActiveChart(r.charts[0].chartData);
          setActiveChartId(r.charts[0].id);
        }
      })
      .catch(() => {});
  }, [user]);

  const handleLogout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Proceed to clear local session even if server unreachable
    }
    setToken(null);
    setUser(null);
  };

  const handleVoiceAction = async (action: 'generate-pdf' | 'print-report' | 'generate-jathagam') => {
    if (action === 'print-report') {
      window.print();
    } else if (action === 'generate-pdf' && activeChart) {
      const res = await apiRequest<{ report: { storagePath: string } }>('/reports/pdf', {
        method: 'POST',
        body: JSON.stringify({
          reportType: 'JATHAGAM',
          language,
          title: `Jathagam - ${activeChart.input.name}`,
          chartId: activeChartId ?? undefined,
          payload: activeChart,
        }),
      });
      await openProtectedPdf(res.report.storagePath);
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B16] text-sm text-[#D4AF37]">
        Initializing VAKYA ASTRO – Professional Edition...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        language={language}
        onLanguageChange={handleLanguageChange}
        onLoginSuccess={(u) => {
          setUser(u);
          if (u.languagePref === 'ta' || u.languagePref === 'en' || u.languagePref === 'tanglish') {
            setLanguage(u.languagePref);
            localStorage.setItem('vakya_astro_lang', u.languagePref);
          }
        }}
      />
    );
  }

  const notifications = panchangam
    ? [
        `Today (${panchangam.date}): ${panchangam.tithi.name} • ${panchangam.nakshatram.name}`,
        `Chandrashtamam: ${panchangam.chandrashtamam.rasiName}`,
        `Rahu Kalam: ${panchangam.rahuKalam}`,
      ]
    : [];

  return (
    <LayoutShell
      activeModule={activeModule}
      onSelectModule={setActiveModule}
      user={user}
      onLogout={handleLogout}
      language={language}
      onLanguageChange={handleLanguageChange}
      globalSearch={globalSearch}
      onGlobalSearch={setGlobalSearch}
      onOpenVoice={() => setVoiceOpen(true)}
      notifications={notifications}
    >
      {activeModule === 'dashboard' && (
        <DashboardPage
          panchangam={panchangam}
          recentCustomers={recentCustomers}
          recentCharts={recentCharts}
          language={language}
          onNavigate={setActiveModule}
          onSelectChart={(ch, id) => {
            setActiveChart(ch);
            setActiveChartId(id);
          }}
        />
      )}

      {activeModule === 'panchangam' && (
        <PanchangamPage
          panchangam={panchangam}
          locations={locations}
          language={language}
          onRefresh={loadPanchangam}
        />
      )}

      {activeModule === 'jathagam' && (
        <JathagamPage
          locations={locations}
          activeChart={activeChart}
          activeChartId={activeChartId}
          language={language}
          onChartGenerated={(ch, id) => {
            setActiveChart(ch);
            setActiveChartId(id);
          }}
        />
      )}

      {activeModule === 'marriage' && <MarriagePage locations={locations} language={language} />}
      {activeModule === 'predictions' && <PredictionsPage activeChart={activeChart} activeChartId={activeChartId} language={language} />}
      {activeModule === 'dasha' && <DashaBhuktiPage activeChart={activeChart} />}
      {activeModule === 'transit' && <TransitPage panchangam={panchangam} activeChart={activeChart} />}
      {activeModule === 'muhurtham' && <MuhurthamPage locations={locations} />}
      {activeModule === 'prasannam' && <PrasannamPage />}
      {activeModule === 'ashtakavarga' && <AshtakavargaPage activeChart={activeChart} />}
      {activeModule === 'yoga-dosha' && <YogaDoshaPage activeChart={activeChart} />}
      {activeModule === 'numerology' && <NumerologyPage />}
      {activeModule === 'vastu' && <VastuPage />}
      {activeModule === 'chat' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0B1222] p-5">
            <h1 className="font-serif-luxury text-xl font-bold text-[#D4AF37]">
              AI Astrology Chat Assistant
            </h1>
          </div>
          <AiChatWidget module="chat" activeChart={activeChart} activeChartId={activeChartId} language={language} />
        </div>
      )}
      {activeModule === 'reports' && <ReportsPage language={language} />}
      {activeModule === 'customers' && <CustomersPage initialSearch={globalSearch} language={language} />}
      {activeModule === 'settings' && <SettingsPage user={user} language={language} />}

      <VoiceAssistantModal
        open={voiceOpen}
        language={language}
        onClose={() => setVoiceOpen(false)}
        onNavigate={setActiveModule}
        onSearch={(q) => {
          setGlobalSearch(q);
          setActiveModule('customers');
        }}
        onTriggerAction={handleVoiceAction}
      />
    </LayoutShell>
  );
}

export default App;
