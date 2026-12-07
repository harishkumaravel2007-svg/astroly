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
import { SharedChartPage } from './pages/SharedChartPage';
import { SittingPasswordGate } from './components/SittingPasswordGate';
import { extractTamilTerm } from './i18n/tamilLabels';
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

const VALID_MODULES: ModuleKey[] = [
  'dashboard', 'panchangam', 'jathagam', 'marriage', 'predictions',
  'dasha', 'transit', 'muhurtham', 'prasannam', 'ashtakavarga',
  'yoga-dosha', 'numerology', 'vastu', 'chat', 'reports', 'customers', 'settings',
];

function parseRouteFromLocation(): { shareToken: string | null; module: ModuleKey } {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const shareMatch = path.match(/^\/share\/([^/]+)$/);
  if (shareMatch?.[1]) {
    return { shareToken: decodeURIComponent(shareMatch[1]), module: 'dashboard' };
  }
  const seg = path.replace(/^\//, '').toLowerCase();
  if (seg === 'sitting') {
    return { shareToken: null, module: 'settings' };
  }
  if (VALID_MODULES.includes(seg as ModuleKey)) {
    return { shareToken: null, module: seg as ModuleKey };
  }
  return { shareToken: null, module: 'dashboard' };
}

export function App() {
  const initialRoute = parseRouteFromLocation();
  const [shareToken, setShareToken] = useState<string | null>(initialRoute.shareToken);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeModule, setActiveModule] = useState<ModuleKey>(initialRoute.module);
  const [sittingUnlocked, setSittingUnlocked] = useState(false);
  const [historyStack, setHistoryStack] = useState<ModuleKey[]>([initialRoute.module]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);
  const [language] = useState<AppLanguage>(() => {
    localStorage.setItem('vakya_astro_lang', 'ta');
    return 'ta';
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
    if (!window.history.state?.module && !shareToken) {
      window.history.replaceState({ module: activeModule, idx: 0 }, '', `/${activeModule}`);
    }
    const handlePopState = (ev: PopStateEvent) => {
      const route = parseRouteFromLocation();
      setShareToken(route.shareToken);
      if (route.shareToken) return;
      const nextMod: ModuleKey = ev.state?.module && VALID_MODULES.includes(ev.state.module)
        ? ev.state.module
        : route.module;
      setSittingUnlocked(false);
      setActiveModule(nextMod);
      if (typeof ev.state?.idx === 'number') {
        setHistoryIdx(ev.state.idx);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (mod: ModuleKey) => {
    if (mod === activeModule && !shareToken) return;
    setShareToken(null);
    setSittingUnlocked(false);
    setActiveModule(mod);
    const nextStack = [...historyStack.slice(0, historyIdx + 1), mod];
    const nextIdx = nextStack.length - 1;
    setHistoryStack(nextStack);
    setHistoryIdx(nextIdx);
    window.history.pushState({ module: mod, idx: nextIdx }, '', `/${mod}`);
  };

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    apiRequest<{ user: UserProfile }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        localStorage.setItem('vakya_astro_lang', 'ta');
      })
      .catch(() => setToken(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLanguageChange = (_lang: AppLanguage) => {
    localStorage.setItem('vakya_astro_lang', 'ta');
    if (user) {
      apiRequest('/auth/language', {
        method: 'PUT',
        body: JSON.stringify({ languagePref: 'ta' }),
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
          language: 'ta',
          title: `சாதகம் - ${activeChart.input.name}`,
          chartId: activeChartId ?? undefined,
          payload: activeChart,
        }),
      });
      await openProtectedPdf(res.report.storagePath);
    }
  };

  if (shareToken) {
    return (
      <SharedChartPage
        token={shareToken}
        onGoLogin={() => {
          setShareToken(null);
          window.history.pushState({ module: 'dashboard', idx: 0 }, '', '/dashboard');
        }}
      />
    );
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070B16] text-sm text-[#D4AF37]">
        வாக்கிய அஸ்ட்ரோ – தொழில்முறை பதிப்பு ஏற்றப்படுகிறது...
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
          localStorage.setItem('vakya_astro_lang', 'ta');
        }}
      />
    );
  }

  const notifications = panchangam
    ? [
        `இன்று (${panchangam.date}): ${extractTamilTerm(panchangam.tithi.name)} • ${panchangam.nakshatram.tamilName}`,
        `சந்திராஷ்டமம்: ${panchangam.chandrashtamam.tamilName || panchangam.chandrashtamam.rasiName}`,
        `இராகு காலம்: ${panchangam.rahuKalam}`,
      ]
    : [];

  return (
    <LayoutShell
      activeModule={activeModule}
      onSelectModule={navigateTo}
      user={user}
      onLogout={handleLogout}
      language={language}
      onLanguageChange={handleLanguageChange}
      globalSearch={globalSearch}
      onGlobalSearch={setGlobalSearch}
      onOpenVoice={() => setVoiceOpen(true)}
      notifications={notifications}
      canGoBack={historyIdx > 0}
      canGoForward={historyIdx < historyStack.length - 1}
      onGoBack={() => window.history.back()}
      onGoForward={() => window.history.forward()}
    >
      {activeModule === 'dashboard' && (
        <DashboardPage
          panchangam={panchangam}
          recentCustomers={recentCustomers}
          recentCharts={recentCharts}
          language={language}
          onNavigate={navigateTo}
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
              செயற்கை நுண்ணறிவு ஜோதிட உரையாடல் உதவியாளர்
            </h1>
          </div>
          <AiChatWidget module="chat" activeChart={activeChart} activeChartId={activeChartId} language={language} />
        </div>
      )}
      {activeModule === 'reports' && <ReportsPage language={language} />}
      {activeModule === 'customers' && <CustomersPage initialSearch={globalSearch} language={language} />}
      {activeModule === 'settings' && (
        sittingUnlocked ? (
          <SettingsPage user={user} language={language} />
        ) : (
          <SittingPasswordGate
            onUnlocked={() => setSittingUnlocked(true)}
            onCancel={() => navigateTo('dashboard')}
          />
        )
      )}

      <VoiceAssistantModal
        open={voiceOpen}
        language={language}
        onClose={() => setVoiceOpen(false)}
        onNavigate={navigateTo}
        onSearch={(q) => {
          setGlobalSearch(q);
          navigateTo('customers');
        }}
        onTriggerAction={handleVoiceAction}
      />
    </LayoutShell>
  );
}

export default App;
