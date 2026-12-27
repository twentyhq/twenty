import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ kvStore: new Map<string, unknown>() }));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: {
    get: async (key: string) => mocks.kvStore.get(key) ?? null,
    set: async (key: string, value: unknown) => {
      mocks.kvStore.set(key, value);
    },
  },
}));

const { getLinkedinHistoryAttachmentDownloadBudget } =
  await import('src/logic-functions/utils/get-linkedin-history-attachment-download-budget.util');

const NOW = Date.UTC(2026, 11, 16, 10);
const HOUR_MILLISECONDS = 60 * 60 * 1000;
const RESET_AT_MS = NOW + 5 * HOUR_MILLISECONDS;

describe('getLinkedinHistoryAttachmentDownloadBudget', () => {
  beforeEach(() => {
    mocks.kvStore.clear();
    vi.useFakeTimers({ now: NOW });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('has room until Unipile reports 90% of its limit used', async () => {
    const budget = getLinkedinHistoryAttachmentDownloadBudget('account-1');

    await budget.recordRateLimit({
      limit: 100,
      remaining: 11,
      resetAtMs: RESET_AT_MS,
    });

    expect(await budget.isUsedUp()).toBe(false);

    await budget.recordRateLimit({
      limit: 100,
      remaining: 10,
      resetAtMs: RESET_AT_MS,
    });

    expect(await budget.isUsedUp()).toBe(true);
  });

  it('follows the limit Unipile reports', async () => {
    const budget = getLinkedinHistoryAttachmentDownloadBudget('account-1');

    await budget.recordRateLimit({
      limit: 50,
      remaining: 5,
      resetAtMs: RESET_AT_MS,
    });

    expect(await budget.isUsedUp()).toBe(true);
  });

  it('has room again once the Unipile window resets', async () => {
    const budget = getLinkedinHistoryAttachmentDownloadBudget('account-1');

    await budget.recordRateLimit({
      limit: 100,
      remaining: 3,
      resetAtMs: RESET_AT_MS,
    });
    vi.setSystemTime(RESET_AT_MS);

    expect(await budget.isUsedUp()).toBe(false);
  });

  it('stays used up when an overlapping download reports an older count', async () => {
    const firstJobBudget =
      getLinkedinHistoryAttachmentDownloadBudget('account-1');
    const secondJobBudget =
      getLinkedinHistoryAttachmentDownloadBudget('account-1');

    await firstJobBudget.recordRateLimit({
      limit: 100,
      remaining: 9,
      resetAtMs: RESET_AT_MS,
    });
    await secondJobBudget.recordRateLimit({
      limit: 100,
      remaining: 12,
      resetAtMs: RESET_AT_MS,
    });

    expect(await firstJobBudget.isUsedUp()).toBe(true);
    expect(await secondJobBudget.isUsedUp()).toBe(true);
  });

  it('counts each connection separately', async () => {
    await getLinkedinHistoryAttachmentDownloadBudget(
      'account-1',
    ).recordRateLimit({ limit: 100, remaining: 0, resetAtMs: RESET_AT_MS });

    expect(
      await getLinkedinHistoryAttachmentDownloadBudget('account-2').isUsedUp(),
    ).toBe(false);
  });
});
