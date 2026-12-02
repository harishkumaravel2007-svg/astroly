import { prisma } from '../prisma/client.js';

export type ProviderName = 'prokerala' | 'gemini' | 'openai';

export interface ProviderRuntimeState {
  enabled: boolean;
  configured: boolean;
  status:
    | 'CONNECTED'
    | 'DISCONNECTED'
    | 'NOT_CONFIGURED'
    | 'DISABLED'
    | 'AUTH_FAILED'
    | 'INSUFFICIENT_CREDITS'
    | 'ERROR';
  lastSuccessfulTestAt: string | null;
  lastError: string | null;
  creditUsage: string | null;
}

export interface IntegrationsState {
  prokerala: ProviderRuntimeState;
  gemini: ProviderRuntimeState;
  openai: ProviderRuntimeState;
}

const SETTING_KEY = 'api_integrations_state';

function defaultState(): IntegrationsState {
  return {
    prokerala: {
      enabled: true,
      configured: Boolean(process.env.PROKERALA_CLIENT_ID && process.env.PROKERALA_CLIENT_SECRET),
      status: process.env.PROKERALA_CLIENT_ID && process.env.PROKERALA_CLIENT_SECRET ? 'DISCONNECTED' : 'NOT_CONFIGURED',
      lastSuccessfulTestAt: null,
      lastError: null,
      creditUsage: null,
    },
    gemini: {
      enabled: true,
      configured: Boolean(process.env.GEMINI_API_KEY),
      status: process.env.GEMINI_API_KEY ? 'DISCONNECTED' : 'NOT_CONFIGURED',
      lastSuccessfulTestAt: null,
      lastError: null,
      creditUsage: null,
    },
    openai: {
      enabled: true,
      configured: Boolean(process.env.OPENAI_API_KEY),
      status: process.env.OPENAI_API_KEY ? 'DISCONNECTED' : 'NOT_CONFIGURED',
      lastSuccessfulTestAt: null,
      lastError: null,
      creditUsage: null,
    },
  };
}

export async function getIntegrationsState(): Promise<IntegrationsState> {
  const base = defaultState();
  try {
    const row = await prisma.setting.findUnique({ where: { key: SETTING_KEY } });
    if (row) {
      const saved = JSON.parse(row.valueJson) as Partial<IntegrationsState>;
      (['prokerala', 'gemini', 'openai'] as ProviderName[]).forEach((k) => {
        if (saved[k]) {
          base[k] = {
            ...base[k],
            enabled: saved[k]!.enabled ?? base[k].enabled,
            lastSuccessfulTestAt: saved[k]!.lastSuccessfulTestAt ?? null,
            lastError: saved[k]!.lastError ?? null,
            creditUsage: saved[k]!.creditUsage ?? null,
            status: !base[k].configured
              ? 'NOT_CONFIGURED'
              : !(saved[k]!.enabled ?? true)
              ? 'DISABLED'
              : saved[k]!.status || base[k].status,
          };
        }
      });
    }
  } catch {
    // Non-fatal fallback to env-derived defaults
  }
  return base;
}

export async function updateProviderState(
  provider: ProviderName,
  patch: Partial<ProviderRuntimeState>
): Promise<IntegrationsState> {
  const current = await getIntegrationsState();
  const next: IntegrationsState = {
    ...current,
    [provider]: {
      ...current[provider],
      ...patch,
      configured:
        provider === 'prokerala'
          ? Boolean(process.env.PROKERALA_CLIENT_ID && process.env.PROKERALA_CLIENT_SECRET)
          : provider === 'gemini'
          ? Boolean(process.env.GEMINI_API_KEY)
          : Boolean(process.env.OPENAI_API_KEY),
    },
  };

  if (!next[provider].configured) {
    next[provider].status = 'NOT_CONFIGURED';
  } else if (!next[provider].enabled) {
    next[provider].status = 'DISABLED';
  }

  await prisma.setting.upsert({
    where: { key: SETTING_KEY },
    update: { valueJson: JSON.stringify(next) },
    create: { key: SETTING_KEY, valueJson: JSON.stringify(next) },
  });
  return next;
}
