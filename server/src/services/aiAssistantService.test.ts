import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../prisma/client.js';
import { generateAstroAiResponse, testOpenAiConnection } from './aiAssistantService.js';

describe('OpenAI API Integration & Gemini Fallback', () => {
  const origOpenAiKey = process.env.OPENAI_API_KEY;
  const origOpenAiModel = process.env.OPENAI_MODEL;
  const origGeminiKey = process.env.GEMINI_API_KEY;
  const origFetch = globalThis.fetch;

  beforeEach(async () => {
    await prisma.setting.deleteMany({
      where: { key: 'integrations_runtime_state_v1' },
    });
  });

  afterEach(() => {
    if (origOpenAiKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = origOpenAiKey;

    if (origOpenAiModel === undefined) delete process.env.OPENAI_MODEL;
    else process.env.OPENAI_MODEL = origOpenAiModel;

    if (origGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = origGeminiKey;

    globalThis.fetch = origFetch;
    vi.restoreAllMocks();
  });

  it('returns NOT_CONFIGURED when OPENAI_API_KEY is missing without calling fetch', async () => {
    delete process.env.OPENAI_API_KEY;
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as any;

    const res = await testOpenAiConnection();
    expect(res.connected).toBe(false);
    expect(res.status).toBe('NOT_CONFIGURED');
    expect(res.errorCode).toBe('not_configured');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('does not retry HTTP 429 insufficient_quota / credit_balance_exhausted', async () => {
    process.env.OPENAI_API_KEY = 'sk-proj-test-dummy-never-logged';
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            type: 'insufficient_quota',
            code: 'credit_balance_exhausted',
            message: 'You have no credits remaining.',
          },
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchSpy as any;

    const res = await testOpenAiConnection();
    expect(res.connected).toBe(false);
    expect(res.status).toBe('ERROR');
    expect(res.errorCode).toBe('credit_balance_exhausted');
    expect(res.error).toContain('OpenAI quota exhausted');
    expect(res.error).not.toContain('sk-proj-test');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('does not retry HTTP 429 billing_hard_limit_reached or HTTP 401 invalid_api_key', async () => {
    process.env.OPENAI_API_KEY = 'sk-proj-invalid-dummy-key';

    const billingSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            type: 'billing_hard_limit_reached',
            code: 'billing_hard_limit_reached',
            message: 'Billing hard limit has been reached.',
          },
        }),
        { status: 429, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = billingSpy as any;
    const billingRes = await testOpenAiConnection();
    expect(billingRes.connected).toBe(false);
    expect(billingRes.errorCode).toBe('billing_hard_limit_reached');
    expect(billingSpy).toHaveBeenCalledTimes(1);

    const authSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            type: 'invalid_request_error',
            code: 'invalid_api_key',
            message: 'Incorrect API key provided.',
          },
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = authSpy as any;
    const authRes = await testOpenAiConnection();
    expect(authRes.connected).toBe(false);
    expect(authRes.errorCode).toBe('invalid_api_key');
    expect(authRes.error).not.toContain('sk-proj-invalid');
    expect(authSpy).toHaveBeenCalledTimes(1);
  });

  it('retries genuine transient HTTP 429 rate_limit_exceeded and succeeds on 200', async () => {
    process.env.OPENAI_API_KEY = 'sk-proj-valid-dummy';
    process.env.OPENAI_MODEL = 'gpt-4o-mini';

    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              type: 'requests',
              code: 'rate_limit_exceeded',
              message: 'Rate limit reached for requests.',
            },
          }),
          { status: 429, headers: { 'Content-Type': 'application/json', 'retry-after': '0' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: 'OK' } }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );
    globalThis.fetch = fetchSpy as any;

    const res = await testOpenAiConnection();
    expect(res.connected).toBe(true);
    expect(res.status).toBe('CONNECTED');
    expect(res.model).toBe('gpt-4o-mini');
    expect(typeof res.latencyMs).toBe('number');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('deduplicates concurrent testOpenAiConnection requests', async () => {
    process.env.OPENAI_API_KEY = 'sk-proj-valid-dummy';
    const fetchSpy = vi.fn().mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 30));
      return new Response(JSON.stringify({ choices: [{ message: { content: 'OK' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchSpy as any;

    const [a, b] = await Promise.all([testOpenAiConnection(), testOpenAiConnection()]);
    expect(a.connected).toBe(true);
    expect(b.connected).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back from Gemini to OpenAI when enabled, and to LOCAL_DETERMINISTIC without faking live AI when OpenAI is 429', async () => {
    process.env.GEMINI_API_KEY = 'AIzaSyDummyTestKey0000000000000000000';
    process.env.OPENAI_API_KEY = 'sk-proj-dummy-fallback';

    // Case 1: Gemini succeeds (primary)
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: 'Gemini Vakya response' }] } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    ) as any;

    const geminiChat = await generateAstroAiResponse({
      message: 'Today panchangam details?',
      language: 'en',
    });
    expect(geminiChat.providerUsed).toBe('GEMINI');
    expect(geminiChat.isLiveAi).toBe(true);
    expect(geminiChat.calculatedFacts.length).toBeGreaterThan(0);

    // Case 2: Gemini fails (403), OpenAI succeeds (fallback)
    globalThis.fetch = vi.fn().mockImplementation(async (url: string | URL) => {
      const u = String(url);
      if (u.includes('generativelanguage.googleapis.com')) {
        return new Response(JSON.stringify({ error: { message: 'Forbidden' } }), { status: 403 });
      }
      return new Response(JSON.stringify({ choices: [{ message: { content: 'OpenAI fallback reply' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as any;

    const openaiChat = await generateAstroAiResponse({
      message: 'Today panchangam details?',
      language: 'en',
    });
    expect(openaiChat.providerUsed).toBe('OPENAI_FALLBACK');
    expect(openaiChat.isLiveAi).toBe(true);
    expect(openaiChat.modelUsed).toBe('gpt-4o-mini');

    // Case 3: Both fail -> LOCAL_DETERMINISTIC with isLiveAi: false and real calculatedFacts
    globalThis.fetch = vi.fn().mockImplementation(async (url: string | URL) => {
      const u = String(url);
      if (u.includes('generativelanguage.googleapis.com')) {
        return new Response(JSON.stringify({ error: { message: 'Forbidden' } }), { status: 403 });
      }
      return new Response(
        JSON.stringify({
          error: { type: 'insufficient_quota', code: 'credit_balance_exhausted', message: 'No credits' },
        }),
        { status: 429 }
      );
    }) as any;

    const localChat = await generateAstroAiResponse({
      message: 'Today panchangam details?',
      language: 'en',
    });
    expect(localChat.providerUsed).toBe('LOCAL_DETERMINISTIC');
    expect(localChat.isLiveAi).toBe(false);
    expect(localChat.fallbackReason).toContain('OpenAI quota exhausted');
    expect(localChat.calculatedFacts.some((f) => f.includes('VAKYA'))).toBe(true);
  });
});
