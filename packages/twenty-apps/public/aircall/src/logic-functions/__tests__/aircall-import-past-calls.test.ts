import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallImportPastCallsHandler } from 'src/logic-functions/aircall-import-past-calls';
import { fakeCoreApi } from 'src/logic-functions/services/__tests__/fake-core-api-client';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { computeTwentyCallId } from 'src/logic-functions/utils/compute-twenty-call-id.util';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

vi.mock('twenty-client-sdk/core', async () => {
  const { fakeCoreApi: fakeApi } =
    await import('src/logic-functions/services/__tests__/fake-core-api-client');

  return fakeApi.module;
});

const PAGE = {
  connectedAccountId: 'connection-1',
  fromUnixSeconds: 1582406210,
  toUnixSeconds: 1584998210,
  page: 1,
};
const RECORDING_URL = 'https://assets.aircall.io/recording/812';
const CALL = {
  id: 812,
  direction: 'inbound',
  started_at: 1584998199,
  answered_at: 1584998205,
  ended_at: 1584998210,
  voicemail: null,
  recording: null,
  raw_digits: '+1 800-123-4567',
  number: { name: 'French Office', digits: '+33 1 76 11 11 11' },
  user: { name: 'John Doe', email: 'john.doe@acme.com' },
  contact: { first_name: 'Gary', last_name: 'Jennings' },
};

const stubAircall = ({
  calls,
  nextPageLink = null,
}: {
  calls: object[];
  nextPageLink?: string | null;
}) => {
  const fetchAircall = vi.fn(async (_url: string) =>
    Response.json({ meta: { next_page_link: nextPageLink }, calls }),
  );

  vi.stubGlobal('fetch', fetchAircall);

  return fetchAircall;
};

const getSavedCallIds = () => [...fakeCoreApi.calls.keys()];

describe('aircallImportPastCallsHandler', () => {
  beforeEach(() => {
    fakeCoreApi.reset();
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.accessTokens.set('connection-1', 'id:token');
    vi.stubEnv('APPLICATION_ID', 'aircall-application');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('should not create people for past calls', async () => {
    vi.stubEnv('AIRCALL_CONTACT_CREATION_POLICY', 'OUTBOUND_AND_INBOUND');
    stubAircall({ calls: [CALL] });

    await aircallImportPastCallsHandler(PAGE);

    expect(getSavedCallIds()).toHaveLength(1);
    expect(fakeCoreApi.people).toEqual([]);
  });

  it('should save the calls of a page and queue the next page', async () => {
    const fetchAircall = stubAircall({
      calls: [CALL, { ...CALL, id: 811 }],
      nextPageLink: 'https://api.aircall.io/v1/calls?page=2',
    });

    await expect(aircallImportPastCallsHandler(PAGE)).resolves.toEqual({
      importedCallCount: 2,
      hasNextPage: true,
    });

    const { searchParams } = new URL(fetchAircall.mock.calls[0][0]);

    expect(Object.fromEntries(searchParams)).toMatchObject({
      from: '1582406210',
      to: '1584998210',
      order: 'desc',
      fetch_contact: 'true',
      page: '1',
    });
    expect(getSavedCallIds()).toEqual([
      computeTwentyCallId('812'),
      computeTwentyCallId('811'),
    ]);
    expect(fakeLogicFunctionSdk.jobs).toEqual([
      {
        payload: { ...PAGE, page: 2 },
        jobId: 'aircall-past-calls-connection-1-1584998210-2',
      },
    ]);
  });

  it('should queue the audio of a recorded call under an id of this import and stop after the last page', async () => {
    stubAircall({ calls: [{ ...CALL, recording: RECORDING_URL }] });

    await expect(aircallImportPastCallsHandler(PAGE)).resolves.toEqual({
      importedCallCount: 1,
      hasNextPage: false,
    });

    expect(fakeLogicFunctionSdk.jobs).toEqual([
      {
        payload: { connectedAccountId: 'connection-1', aircallCallId: '812' },
        jobId: 'aircall-recording-812-1584998210',
      },
    ]);
  });

  it('should leave a call that is still going on to the webhook', async () => {
    stubAircall({ calls: [{ ...CALL, ended_at: null }] });

    await aircallImportPastCallsHandler(PAGE);

    expect(getSavedCallIds()).toEqual([]);
  });

  it('should keep a title changed in Twenty and add what the call misses', async () => {
    const id = computeTwentyCallId('812');
    const existingCall = Object.assign({ id }, { title: 'Renewal with Gary' });

    fakeCoreApi.calls.set(id, existingCall);
    stubAircall({ calls: [{ ...CALL, recording: RECORDING_URL }] });

    await aircallImportPastCallsHandler(PAGE);

    expect(fakeCoreApi.calls.get(id)).toEqual(existingCall);
    expect(fakeCoreApi.callParticipants.size).toBe(2);
    expect(fakeCoreApi.callRecordings.size).toBe(1);
  });

  it('should leave a call that was deleted in Twenty deleted', async () => {
    const id = computeTwentyCallId('812');
    const deletedCall = { id, deletedAt: '2026-12-24T10:00:00.000Z' };

    fakeCoreApi.calls.set(id, deletedCall);
    stubAircall({ calls: [{ ...CALL, recording: RECORDING_URL }] });

    await aircallImportPastCallsHandler(PAGE);

    expect(fakeCoreApi.calls.get(id)).toEqual(deletedCall);
    expect(fakeLogicFunctionSdk.jobs).toEqual([]);
  });

  it('should save the other calls and ask for a retry when one call fails', async () => {
    stubAircall({ calls: [CALL, { ...CALL, id: 811 }] });
    fakeCoreApi.failures.push(new Error('Twenty is down'));

    await expect(aircallImportPastCallsHandler(PAGE)).rejects.toThrow(
      '812: Twenty is down',
    );
    expect(getSavedCallIds()).toEqual([computeTwentyCallId('811')]);

    await aircallImportPastCallsHandler(PAGE);

    expect(getSavedCallIds()).toHaveLength(2);
  });

  it('should ask for a retry when Aircall fails', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 429 }));

    await expect(aircallImportPastCallsHandler(PAGE)).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it('should save the readable calls of a page that has an unreadable one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    stubAircall({ calls: [{ id: 'unknown' }, CALL] });

    await expect(aircallImportPastCallsHandler(PAGE)).resolves.toMatchObject({
      importedCallCount: 1,
    });
    expect(warn).toHaveBeenCalledOnce();
  });
});
