import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ALLO_APPLY_CONTACT_SYNC_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

const mocks = vi.hoisted(() => ({ mutation: vi.fn() }));

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class MetadataApiClient {
    mutation = mocks.mutation;
  },
}));

const { saveAlloContactSyncOrThrow } =
  await import('src/front-components/utils/save-allo-contact-sync-or-throw.util');

const buildSettingSave = (value: string) => ({
  updateOneApplicationVariable: {
    __args: { key: 'ALLO_CONTACT_SYNC_ENABLED', value },
  },
});

const buildSyncChangeJob = (isContactSyncEnabled: boolean) => ({
  enqueueJobs: {
    __args: {
      input: {
        logicFunctionUniversalIdentifier:
          ALLO_APPLY_CONTACT_SYNC_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        jobs: [{ payload: { isContactSyncEnabled } }],
        retryLimit: 3,
        delayMs: 15_000,
      },
    },
    enqueued: true,
  },
});

const sentMutations = () =>
  mocks.mutation.mock.calls.map(([mutation]) => mutation);

describe('saveAlloContactSyncOrThrow', () => {
  beforeEach(() => {
    mocks.mutation.mockReset();
    mocks.mutation.mockResolvedValue({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts sending everyone once the setting is on', async () => {
    await saveAlloContactSyncOrThrow(true);

    expect(sentMutations()).toEqual([
      buildSettingSave('true'),
      buildSyncChangeJob(true),
    ]);
  });

  it('hands over for the app logs that the setting was turned off', async () => {
    await saveAlloContactSyncOrThrow(false);

    expect(sentMutations()).toEqual([
      buildSettingSave('false'),
      buildSyncChangeJob(false),
    ]);
  });

  it('stays turned off when that cannot be handed over', async () => {
    const enqueueError = new Error('queue unavailable');
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    mocks.mutation
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(enqueueError);

    await expect(saveAlloContactSyncOrThrow(false)).resolves.toBeUndefined();
    expect(sentMutations()).toEqual([
      buildSettingSave('false'),
      buildSyncChangeJob(false),
    ]);
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(
      '[allo] Contact sync is off, but App logs will not show it',
      enqueueError,
    );
  });

  it('turns the setting off again when sending everyone cannot start', async () => {
    const startError = new Error('queue unavailable');

    mocks.mutation.mockResolvedValueOnce({}).mockRejectedValueOnce(startError);

    await expect(saveAlloContactSyncOrThrow(true)).rejects.toBe(startError);
    expect(sentMutations()).toEqual([
      buildSettingSave('true'),
      buildSyncChangeJob(true),
      buildSettingSave('false'),
    ]);
  });
});
