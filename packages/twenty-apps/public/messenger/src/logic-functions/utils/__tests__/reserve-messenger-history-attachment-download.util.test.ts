import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = vi.hoisted(() => new Map<string, unknown>());

vi.mock('twenty-sdk/logic-function', () => ({
  kv: {
    get: async (key: string) => store.get(key) ?? null,
    set: async (key: string, value: unknown) => {
      store.set(key, value);
    },
  },
}));

const { reserveMessengerHistoryAttachmentDownload } =
  await import('src/logic-functions/utils/reserve-messenger-history-attachment-download.util');

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

const reserveTimes = async (count: number) => {
  const results: boolean[] = [];

  for (let index = 0; index < count; index++) {
    results.push(await reserveMessengerHistoryAttachmentDownload('account-1'));
  }

  return results;
};

describe('reserveMessengerHistoryAttachmentDownload', () => {
  beforeEach(() => {
    store.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-16T10:00:00Z'));
  });

  it('allows 90 downloads a day and keeps the rest for live messages', async () => {
    const results = await reserveTimes(91);

    expect(results.filter(Boolean)).toHaveLength(90);
    expect(results[90]).toBe(false);
  });

  it('allows downloads again once the day has passed', async () => {
    await reserveTimes(90);

    vi.setSystemTime(Date.now() + DAY_MILLISECONDS);

    expect(await reserveMessengerHistoryAttachmentDownload('account-1')).toBe(
      true,
    );
  });

  it('counts each connection separately', async () => {
    await reserveTimes(90);

    expect(await reserveMessengerHistoryAttachmentDownload('account-2')).toBe(
      true,
    );
  });
});
