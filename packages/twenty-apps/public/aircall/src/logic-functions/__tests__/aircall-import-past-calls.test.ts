import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallImportPastCallsHandler } from 'src/logic-functions/aircall-import-past-calls';
import { fakeCoreApi } from 'src/logic-functions/services/__tests__/fake-core-api-client';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { computeTwentyCallId } from 'src/logic-functions/utils/compute-twenty-call-id.util';
import { computeTwentyCallRecordingId } from 'src/logic-functions/utils/compute-twenty-call-recording-id.util';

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

const RECORDED_CALL = { ...CALL, recording: RECORDING_URL };
const RECORDING_ID = computeTwentyCallRecordingId('812');
const TRANSCRIPTION = {
  content: {
    utterances: [
      { start_time: 2.1, text: 'Hi, Gary here.', participant_type: 'external' },
    ],
  },
};
const SUMMARY = { content: 'Gary asked for a **quote**.' };

const stubAircall = ({
  calls,
  nextPageLink = null,
  transcription,
  summary,
  unavailableStatus = 404,
}: {
  calls: object[];
  nextPageLink?: string | null;
  transcription?: object;
  summary?: object;
  unavailableStatus?: number;
}) => {
  const respondUnavailable = () =>
    new Response(null, { status: unavailableStatus });
  const fetchAircall = vi.fn(async (url: string) => {
    if (url.endsWith('/transcription')) {
      return isDefined(transcription)
        ? Response.json({ transcription })
        : respondUnavailable();
    }

    if (url.endsWith('/summary')) {
      return isDefined(summary)
        ? Response.json({ summary })
        : respondUnavailable();
    }

    return Response.json({ meta: { next_page_link: nextPageLink }, calls });
  });

  vi.stubGlobal('fetch', fetchAircall);

  return fetchAircall;
};

const getInsightPaths = (fetchAircall: ReturnType<typeof stubAircall>) =>
  fetchAircall.mock.calls
    .map(([url]) => new URL(url).pathname)
    .filter((path) => path !== '/v1/calls');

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

  it('should add the transcript and the summary of a call', async () => {
    stubAircall({
      calls: [RECORDED_CALL],
      transcription: TRANSCRIPTION,
      summary: SUMMARY,
    });

    await aircallImportPastCallsHandler(PAGE);

    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toMatchObject({
      callId: computeTwentyCallId('812'),
      transcript: [
        {
          words: [
            { text: 'Hi, Gary here.', start_timestamp: { relative: 2.1 } },
          ],
        },
      ],
      summary: { blocknote: null, markdown: 'Gary asked for a **quote**.' },
    });
  });

  it('should add the transcript of a call that has no summary', async () => {
    stubAircall({ calls: [RECORDED_CALL], transcription: TRANSCRIPTION });

    await aircallImportPastCallsHandler(PAGE);

    const recording = fakeCoreApi.callRecordings.get(RECORDING_ID);

    expect(recording).toHaveProperty('transcript');
    expect(recording).not.toHaveProperty('summary');
  });

  it('should ask for the transcript and the summary of each recorded call that may have them', async () => {
    const fetchAircall = stubAircall({
      calls: [RECORDED_CALL, { ...RECORDED_CALL, id: 811 }],
    });

    await expect(aircallImportPastCallsHandler(PAGE)).resolves.toMatchObject({
      importedCallCount: 2,
    });
    expect(getInsightPaths(fetchAircall)).toEqual([
      '/v1/calls/812/transcription',
      '/v1/calls/812/summary',
      '/v1/calls/811/transcription',
      '/v1/calls/811/summary',
    ]);
  });

  it('should stop asking for the other calls when the Aircall plan has no AI', async () => {
    const fetchAircall = stubAircall({
      calls: [RECORDED_CALL, { ...RECORDED_CALL, id: 811 }],
      unavailableStatus: 403,
    });

    await expect(aircallImportPastCallsHandler(PAGE)).resolves.toMatchObject({
      importedCallCount: 2,
    });
    expect(getInsightPaths(fetchAircall)).toEqual([
      '/v1/calls/812/transcription',
      '/v1/calls/812/summary',
    ]);
  });

  it('should not ask for the transcript and the summary of a call without audio', async () => {
    const fetchAircall = stubAircall({ calls: [CALL] });

    await aircallImportPastCallsHandler(PAGE);

    expect(getInsightPaths(fetchAircall)).toEqual([]);
    expect(fakeCoreApi.callRecordings.size).toBe(0);
  });

  it('should keep a summary changed in Twenty and add the missing transcript', async () => {
    const summary = { markdown: 'Gary wants to renew.' };

    fakeCoreApi.callRecordings.set(
      RECORDING_ID,
      Object.assign({ id: RECORDING_ID }, { summary }),
    );

    const fetchAircall = stubAircall({
      calls: [RECORDED_CALL],
      transcription: TRANSCRIPTION,
      summary: SUMMARY,
    });

    await aircallImportPastCallsHandler(PAGE);

    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toMatchObject({
      summary,
      transcript: expect.any(Array),
    });
    expect(fetchAircall).not.toHaveBeenCalledWith(
      expect.stringContaining('/summary'),
      expect.anything(),
    );
  });

  it('should leave a recording that was deleted in Twenty deleted', async () => {
    const deletedRecording = {
      id: RECORDING_ID,
      deletedAt: '2026-12-24T10:00:00.000Z',
    };

    fakeCoreApi.callRecordings.set(RECORDING_ID, deletedRecording);

    const fetchAircall = stubAircall({
      calls: [RECORDED_CALL],
      transcription: TRANSCRIPTION,
      summary: SUMMARY,
    });

    await aircallImportPastCallsHandler(PAGE);

    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toEqual(
      deletedRecording,
    );
    expect(fetchAircall).toHaveBeenCalledOnce();
  });

  it('should ask for a retry when Aircall fails to give the summary', async () => {
    stubAircall({ calls: [RECORDED_CALL], unavailableStatus: 500 });

    await expect(aircallImportPastCallsHandler(PAGE)).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(getSavedCallIds()).toEqual([computeTwentyCallId('812')]);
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
