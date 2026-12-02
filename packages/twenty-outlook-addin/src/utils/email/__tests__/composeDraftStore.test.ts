import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { COMPOSE_DRAFT_REFRESH_MS } from '../../../constants/COMPOSE_DRAFT_REFRESH_MS';
import { type ComposeDraft } from '../../../types/ComposeDraft';

const reader = vi.hoisted(() => ({ readComposeDraft: vi.fn() }));

vi.mock('../readComposeDraft', () => ({
  readComposeDraft: reader.readComposeDraft,
}));

const draft = (subject: string): ComposeDraft => ({ subject, to: [], cc: [] });

// The store keeps module state, so each test loads a fresh copy
const loadStore = () => import('../composeDraftStore');

const flushReads = () => vi.advanceTimersByTimeAsync(0);

describe('composeDraftStore', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    reader.readComposeDraft.mockReset();
    vi.stubGlobal('Office', {
      context: {
        mailbox: {
          item: { itemType: 'message', subject: { getAsync: () => {} } },
        },
      },
      MailboxEnums: { ItemType: { Message: 'message' } },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('reads the draft on a timer only while someone listens', async () => {
    reader.readComposeDraft.mockResolvedValue(draft('Hello'));
    const { subscribeToComposeDraft, getComposeDraftSnapshot } =
      await loadStore();

    const unsubscribe = subscribeToComposeDraft(() => {});

    await flushReads();
    expect(getComposeDraftSnapshot()).toEqual(draft('Hello'));

    await vi.advanceTimersByTimeAsync(COMPOSE_DRAFT_REFRESH_MS);
    expect(reader.readComposeDraft).toHaveBeenCalledTimes(2);

    unsubscribe();
    await vi.advanceTimersByTimeAsync(COMPOSE_DRAFT_REFRESH_MS * 3);
    expect(reader.readComposeDraft).toHaveBeenCalledTimes(2);
  });

  it('notifies only when the draft changes, and keeps it when a read fails', async () => {
    reader.readComposeDraft
      .mockResolvedValueOnce(draft('Hello'))
      .mockResolvedValueOnce(draft('Hello'))
      .mockRejectedValueOnce(new Error('Busy'))
      .mockResolvedValueOnce(draft('Hello again'));
    const { subscribeToComposeDraft, getComposeDraftSnapshot } =
      await loadStore();
    const listener = vi.fn();

    subscribeToComposeDraft(listener);
    await flushReads();
    await vi.advanceTimersByTimeAsync(COMPOSE_DRAFT_REFRESH_MS);
    await vi.advanceTimersByTimeAsync(COMPOSE_DRAFT_REFRESH_MS);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(getComposeDraftSnapshot()).toEqual(draft('Hello'));

    await vi.advanceTimersByTimeAsync(COMPOSE_DRAFT_REFRESH_MS);

    expect(listener).toHaveBeenCalledTimes(2);
    expect(getComposeDraftSnapshot()).toEqual(draft('Hello again'));
  });

  it('ignores a slow read that a newer one has overtaken', async () => {
    let resolveFirst: (value: ComposeDraft) => void = () => {};

    reader.readComposeDraft
      .mockReturnValueOnce(
        new Promise<ComposeDraft>((resolve) => {
          resolveFirst = resolve;
        }),
      )
      .mockResolvedValueOnce(draft('Newer'));
    const { subscribeToComposeDraft, getComposeDraftSnapshot } =
      await loadStore();

    subscribeToComposeDraft(() => {});
    await vi.advanceTimersByTimeAsync(COMPOSE_DRAFT_REFRESH_MS);
    resolveFirst(draft('Older'));
    await flushReads();

    expect(getComposeDraftSnapshot()).toEqual(draft('Newer'));
  });
});
