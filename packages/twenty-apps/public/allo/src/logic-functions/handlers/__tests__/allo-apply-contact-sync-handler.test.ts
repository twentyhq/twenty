import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import { ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const { alloApplyContactSyncHandler } =
  await import('src/logic-functions/handlers/allo-apply-contact-sync-handler');

const CONNECTION_ID = 'connection-1';

describe('alloApplyContactSyncHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: 'ak_live_test_key',
    });
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'true');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('should send everyone again each time the contact sync is turned on', async () => {
    await alloApplyContactSyncHandler({});
    await alloApplyContactSyncHandler({ isContactSyncEnabled: true });

    expect(
      new Set(
        fakeLogicFunctionSdk.enqueuedJobs.flatMap(({ jobs }) =>
          (jobs ?? []).map(({ jobId }) => jobId),
        ),
      ).size,
    ).toBe(2);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({
        logicFunctionUniversalIdentifier:
          ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      }),
      expect.objectContaining({
        jobs: [
          expect.objectContaining({
            payload: {
              connectedAccountId: CONNECTION_ID,
              runId: fakeLogicFunctionSdk.values.get(
                `allo-people-sync:${CONNECTION_ID}`,
              ),
              page: 1,
            },
          }),
        ],
      }),
    ]);
  });

  it('should send nobody when the contact sync was turned off meanwhile', async () => {
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'false');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    await expect(
      alloApplyContactSyncHandler({ isContactSyncEnabled: true }),
    ).resolves.toEqual({
      startedConnectionCount: 0,
    });
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
    expect(log).toHaveBeenCalledExactlyOnceWith(
      '[allo] Contact sync turned on, then off before it started: nobody is sent to Allo',
    );
  });

  it.each([
    {
      name: 'was turned off',
      isContactSyncEnabled: false,
      line: '[allo] Contact sync turned off',
    },
    {
      name: 'was turned on',
      isContactSyncEnabled: true,
      line: '[allo] Contact sync turned on: sending everyone with a phone number to Allo',
    },
  ])(
    'should say in the app logs that the contact sync $name',
    async ({ isContactSyncEnabled, line }) => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});

      await expect(
        alloApplyContactSyncHandler({ isContactSyncEnabled }),
      ).resolves.toEqual({
        startedConnectionCount: isContactSyncEnabled ? 1 : 0,
      });
      expect(log).toHaveBeenCalledExactlyOnceWith(line);
    },
  );

  it('should say in the app logs that no Allo account is connected', async () => {
    fakeLogicFunctionSdk.reset();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await alloApplyContactSyncHandler({ isContactSyncEnabled: true });

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      '[allo] Contact sync turned on, but no Allo account is connected: people are sent once one is',
    );
  });

  it('should ask Twenty to retry when the run cannot be stored', async () => {
    fakeLogicFunctionSdk.breakKv({
      operation: 'set',
      key: `allo-people-sync:${CONNECTION_ID}`,
      error: new Error('key-value store unavailable'),
    });

    await expect(
      alloApplyContactSyncHandler({ isContactSyncEnabled: true }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });
});
