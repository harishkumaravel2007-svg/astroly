import React, { useState } from 'react';
import {
  LayoutDashboard, CalendarDays, Sparkles, HeartHandshake, Compass, Clock,
  Orbit, CalendarCheck, HelpCircle, Grid3X3, ShieldAlert, Hash, Home,
  MessageSquare, FileText, Users, Settings, ChevronLeft, ChevronRight,
  Search, Bell, Mic, LogOut, Menu, PlusCircle, ArrowLeft, ArrowRight
} from 'lucide-react';
import { getT } from '../i18n/translations';
import { toTamilRole, toTamilUserName } from '../i18n/tamilLabels';
import { AppLanguage, ModuleKey, UserProfile } from '../types/astro';

export const SIDEBAR_ITEMS: Array<{ key: ModuleKey; label: string; tamil: string; icon: React.ComponentType<any> }> = [
  { key: 'dashboard', label: 'Dashboard', tamil: 'முகப்பு', icon: LayoutDashboard },
  { key: 'panchangam', label: 'Daily Panchangam', tamil: 'பஞ்சாங்கம்', icon: CalendarDays },
  { key: 'jathagam', label: 'Jathagam', tamil: 'ஜாதகம்', icon: Sparkles },
  { key: 'marriage', label: 'Marriage Matching', tamil: 'திருமண பொருத்தம்', icon: HeartHandshake },
  { key: 'predictions', label: 'Horoscope Predictions', tamil: 'பலன்கள்', icon: Compass },
  { key: 'dasha', label: 'Dasha & Bhukti', tamil: 'தசா புக்தி', icon: Clock },
  { key: 'transit', label: 'Transit / Gochara', tamil: 'கோசாரம்', icon: Orbit },
  { key: 'muhurtham', label: 'Muhurtham', tamil: 'முகூர்த்தம்', icon: CalendarCheck },
  { key: 'prasannam', label: 'Prasannam', tamil: 'பிரசன்னம்', icon: HelpCircle },
  { key: 'ashtakavarga', label: 'Ashtakavarga', tamil: 'அஷ்டவர்க்கம்', icon: Grid3X3 },
  { key: 'yoga-dosha', label: 'Yogam & Dosham', tamil: 'யோகம் & தோஷம்', icon: ShieldAlert },
  { key: 'numerology', label: 'Numerology', tamil: 'எண் கணிதம்', icon: Hash },
  { key: 'vastu', label: 'Vastu', tamil: 'வாஸ்து', icon: Home },
  { key: 'chat', label: 'Astrology Chat Assistant', tamil: 'AI ஆலோசகர்', icon: MessageSquare },
  { key: 'reports', label: 'Reports & PDF Library', tamil: 'அறிக்கைகள்', icon: FileText },
  { key: 'customers', label: 'Customer Records', tamil: 'வாடிக்கையாளர்கள்', icon: Users },
  { key: 'settings', label: 'Settings', tamil: 'அமைப்புகள்', icon: Settings },
];

interface Props {
  activeModule: ModuleKey;
  onSelectModule: (m: ModuleKey) => void;
  user: UserProfile;
  onLogout: () => void;
  language: AppLanguage;
  onLanguageChange: (l: AppLanguage) => void;
  globalSearch: string;
  onGlobalSearch: (q: string) => void;
  onOpenVoice: () => void;
  notifications: string[];
  canGoBack?: boolean;
  canGoForward?: boolean;
  onGoBack?: () => void;
  onGoForward?: () => void;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<Props> = ({
  activeModule,
  onSelectModule,
  user,
  onLogout,
  language,
  onLanguageChange,
  globalSearch,
  onGlobalSearch,
  onOpenVoice,
  notifications,
  canGoBack = false,
  canGoForward = false,
  onGoBack,
  onGoForward,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const t = getT(language);

  const todayDisplay = new Date().toLocaleDateString('ta-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="relative flex min-h-screen overflow-x-hidden bg-[#070B16] text-[#FBF8F1]">
      {/* SUBTLE THIRUVALLUVAR BACKGROUND WATERMARK (Every Page) */}
      <div className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden">
        <img
          src="/images/thiruvalluvar-portrait.jpg"
          alt="திருவள்ளுவர்"
          className="h-[340px] w-[340px] rounded-full object-cover opacity-[0.045] grayscale-[20%] md:h-[460px] md:w-[460px]"
        />
      </div>

      {/* LEFT SIDEBAR */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-30 flex flex-col border-r border-[#D4AF37]/20 bg-[#0A0F1E]/95 backdrop-blur-md transition-all duration-200 lg:static ${
          collapsed ? 'w-18' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#D4AF37]/20 px-4">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <img
                src="/images/thiruvalluvar-portrait.jpg"
                alt="திருவள்ளுவர்"
                className="h-9 w-9 rounded-full border border-[#D4AF37]/60 object-cover"
              />
              <div>
                <div className="font-serif-luxury text-sm font-bold tracking-wider text-[#D4AF37]">
                  {t.appTitle}
                </div>
                <div className="text-[10px] text-[#C9C0AE]">{t.edition}</div>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden rounded-lg p-1.5 text-[#C9C0AE] hover:bg-[#121B31] hover:text-[#D4AF37] lg:block"
            title={collapsed ? 'பட்டியலை விரிவாக்கு' : 'பட்டியலைச் சுருக்கு'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.key;
            return (
              <button
                key={item.key}
                onClick={() => {
                  onSelectModule(item.key);
                  setMobileOpen(false);
                }}
                title={t.nav[item.key]}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                  active
                    ? 'border border-[#D4AF37]/40 bg-gradient-to-r from-[#D4AF37]/20 to-transparent text-[#D4AF37]'
                    : 'text-[#C9C0AE] hover:bg-[#121B31] hover:text-[#FBF8F1]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && (
                  <span className="truncate">
                    {t.nav[item.key]}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* MAIN COLUMN */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* TOP NAVIGATION */}
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#D4AF37]/20 bg-[#0A0F1E]/90 px-4 backdrop-blur-md">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="பட்டியல்"
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[#D4AF37]/25 p-1.5 text-[#D4AF37] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onGoBack}
                disabled={!canGoBack}
                title="முந்தைய பக்கம்"
                aria-label="பின்"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[#D4AF37]/25 bg-[#121B31] text-[#D4AF37] transition hover:border-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onGoForward}
                disabled={!canGoForward}
                title="அடுத்த பக்கம்"
                aria-label="முன்"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[#D4AF37]/25 bg-[#121B31] text-[#D4AF37] transition hover:border-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="relative hidden sm:block">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#C9C0AE]" />
              <input
                value={globalSearch}
                onChange={(e) => onGlobalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && globalSearch.trim()) onSelectModule('customers');
                }}
                placeholder={t.common.searchPlaceholder}
                className="w-60 rounded-lg border border-[#D4AF37]/25 bg-[#070B16] py-1.5 pl-8 pr-3 text-xs text-[#FBF8F1] focus:border-[#D4AF37] focus:outline-none md:w-72"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden rounded-lg border border-[#D4AF37]/20 bg-[#121B31] px-2.5 py-1 text-xs text-[#EAE2D0] md:inline-block">
              {todayDisplay}
            </span>

            {/* Quick Action */}
            <button
              onClick={() => onSelectModule('jathagam')}
              className="hidden items-center gap-1 rounded-lg bg-[#D4AF37]/15 px-2.5 py-1.5 text-xs font-medium text-[#D4AF37] hover:bg-[#D4AF37]/25 sm:flex"
            >
              <PlusCircle className="h-3.5 w-3.5" /> {t.common.newJathagam}
            </button>

            {/* Pure Tamil Badge */}
            <span
              onClick={() => onLanguageChange('ta')}
              className="rounded-lg border border-[#D4AF37]/25 bg-[#121B31] px-2.5 py-1.5 text-xs font-medium text-[#D4AF37]"
            >
              தமிழ்
            </span>

            {/* Voice Assistant */}
            <button
              onClick={onOpenVoice}
              title={t.common.voice}
              className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#D4AF37] to-[#B8860B] px-2.5 py-1.5 text-xs font-semibold text-[#070B16] shadow hover:brightness-110"
            >
              <Mic className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{t.common.voice}</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg border border-[#D4AF37]/25 bg-[#121B31] p-1.5 text-[#EAE2D0] hover:text-[#D4AF37]"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#D4AF37]" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[#D4AF37]/30 bg-[#0B1222] p-3 shadow-2xl">
                  <div className="mb-2 text-xs font-semibold text-[#D4AF37]">{t.common.alertsTitle}</div>
                  <div className="space-y-1.5 text-xs text-[#EAE2D0]">
                    {notifications.map((n, i) => (
                      <div key={i} className="rounded bg-[#121B31] p-2">
                        {n}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile + Logout */}
            <div className="flex items-center gap-2 border-l border-[#D4AF37]/20 pl-2.5">
              <div className="hidden text-right md:block">
                <div className="text-xs font-semibold text-[#FBF8F1]">{toTamilUserName(user.name, user.role)}</div>
                <div className="text-[10px] text-[#D4AF37]">{toTamilRole(user.role)}</div>
              </div>
              <button
                onClick={onLogout}
                title={t.common.signOut}
                className="rounded-lg border border-[#D4AF37]/25 p-1.5 text-[#C9C0AE] hover:border-red-500/50 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        {/* MAIN CONTENT */}
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
};
