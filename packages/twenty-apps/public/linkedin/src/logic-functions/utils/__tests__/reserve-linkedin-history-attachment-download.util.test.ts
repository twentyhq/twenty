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

const { reserveLinkedinHistoryAttachmentDownload } =
  await import('src/logic-functions/utils/reserve-linkedin-history-attachment-download.util');

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

const reserveTimes = async (count: number) => {
  const results: boolean[] = [];

  for (let index = 0; index < count; index++) {
    results.push(await reserveLinkedinHistoryAttachmentDownload('account-1'));
  }

  return results;
};

describe('reserveLinkedinHistoryAttachmentDownload', () => {
  beforeEach(() => {
    mocks.kvStore.clear();
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 16, 10) });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows 90 downloads a day and keeps the rest for live messages', async () => {
    const results = await reserveTimes(91);

    expect(results.filter(Boolean)).toHaveLength(90);
    expect(results[90]).toBe(false);
  });

  it('allows downloads again once the day has passed', async () => {
    await reserveTimes(90);

    vi.setSystemTime(Date.now() + DAY_MILLISECONDS);

    expect(await reserveLinkedinHistoryAttachmentDownload('account-1')).toBe(
      true,
    );
  });

  it('never allows more than 90 downloads over any 24 hours', async () => {
    await reserveTimes(1);
    vi.setSystemTime(Date.now() + DAY_MILLISECONDS / 2);
    await reserveTimes(89);
    vi.setSystemTime(Date.now() + DAY_MILLISECONDS / 2);

    expect(await reserveTimes(2)).toEqual([true, false]);
  });

  it('counts each connection separately', async () => {
    await reserveTimes(90);

    expect(await reserveLinkedinHistoryAttachmentDownload('account-2')).toBe(
      true,
    );
  });
});
