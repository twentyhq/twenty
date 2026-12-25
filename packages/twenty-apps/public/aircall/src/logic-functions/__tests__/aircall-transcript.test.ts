import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallWebhookHandler } from 'src/logic-functions/aircall-webhook';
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

const TOKEN = '45XXYYZZa08';
const CALL_ID = computeTwentyCallId('812');
const RECORDING_ID = computeTwentyCallRecordingId('812');
const TWENTY_CALL = {
  id: CALL_ID,
  title: 'Call with Gary Jennings',
  direction: 'INBOUND',
  callParticipants: {
    edges: [
      { node: { role: 'TO', displayName: 'John Doe' } },
      {
        node: {
          role: 'FROM',
          displayName: 'Gary (Aircall)',
          person: { name: { firstName: 'Gary', lastName: 'Jennings' } },
        },
      },
    ],
  },
};
const UTTERANCES = [
  {
    start_time: 0.5,
    text: 'Acme, hello?',
    participant_type: 'internal',
    user_id: 123,
  },
  { start_time: 2.1, text: 'Hi, Gary here.', participant_type: 'external' },
];

const deliver = (data: object = { id: 68271, call_id: 812 }) =>
  aircallWebhookHandler({
    queryStringParameters: { connectionId: 'connection-1', setupId: 'setup-1' },
    body: { event: 'transcription.created', token: TOKEN, data },
  });

describe('aircallWebhookHandler with a transcription', () => {
  beforeEach(() => {
    fakeCoreApi.reset();
    fakeCoreApi.calls.set(CALL_ID, TWENTY_CALL);
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.values.set('aircall-webhook:connection-1:setup-1', {
      webhookId: 'webhook-1',
      token: TOKEN,
    });
    fakeLogicFunctionSdk.accessTokens.set('connection-1', 'id:token');
    vi.stubEnv('APPLICATION_ID', 'aircall-application');
    vi.stubGlobal('fetch', async () =>
      Response.json({ transcription: { content: { utterances: UTTERANCES } } }),
    );
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('should add the transcript to the recording and keep its audio', async () => {
    const audio = [{ fileId: 'file-1', label: 'recording.mp3' }];

    fakeCoreApi.callRecordings.set(
      RECORDING_ID,
      Object.assign({ id: RECORDING_ID }, { audio }),
    );

    await expect(deliver()).resolves.toEqual({
      success: true,
      callId: '812',
      outcome: 'TRANSCRIPT_SAVED',
    });
    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toMatchObject({
      audio,
      transcript: [
        {
          participant: { name: 'John Doe' },
          words: [{ text: 'Acme, hello?', start_timestamp: { relative: 0.5 } }],
        },
        {
          participant: { name: 'Gary Jennings' },
          words: [
            { text: 'Hi, Gary here.', start_timestamp: { relative: 2.1 } },
          ],
        },
      ],
    });
  });

  it('should save the transcript when the recording does not exist yet', async () => {
    await deliver();

    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toMatchObject({
      callId: CALL_ID,
      title: 'Call with Gary Jennings',
      transcript: expect.any(Array),
    });
  });

  it('should keep a recording that was deleted in Twenty deleted', async () => {
    const deletedRecording = {
      id: RECORDING_ID,
      deletedAt: '2026-12-24T10:00:00.000Z',
    };

    fakeCoreApi.callRecordings.set(RECORDING_ID, deletedRecording);
    await deliver();

    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toEqual(
      deletedRecording,
    );
  });

  it('should save nothing for a call that was deleted in Twenty', async () => {
    fakeCoreApi.calls.set(CALL_ID, {
      id: CALL_ID,
      deletedAt: '2026-12-24T10:00:00.000Z',
    });

    await expect(deliver()).resolves.toMatchObject({
      outcome: 'SKIPPED_DELETED',
    });
    expect(fakeCoreApi.callRecordings.size).toBe(0);
  });

  it('should ask for a retry when the call is not saved yet', async () => {
    fakeCoreApi.calls.clear();

    await expect(deliver()).rejects.toBeInstanceOf(RetryableLogicFunctionError);
    expect(fakeCoreApi.callRecordings.size).toBe(0);
  });

  it('should read the numbers that Aircall sends as text', async () => {
    vi.stubGlobal('fetch', async () =>
      Response.json({
        transcription: {
          content: {
            utterances: UTTERANCES.map((utterance) => ({
              ...utterance,
              start_time: String(utterance.start_time),
            })),
          },
        },
      }),
    );

    await expect(deliver({ id: 68271, call_id: '812' })).resolves.toMatchObject(
      { callId: '812', outcome: 'TRANSCRIPT_SAVED' },
    );
    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toMatchObject({
      transcript: [
        { words: [{ start_timestamp: { relative: 0.5 } }] },
        { words: [{ start_timestamp: { relative: 2.1 } }] },
      ],
    });
  });

  it('should not save an empty transcript when no utterance can be read', async () => {
    vi.stubGlobal('fetch', async () =>
      Response.json({
        transcription: { content: { utterances: [{ text: 'Hello' }] } },
      }),
    );

    await expect(deliver()).rejects.toBeInstanceOf(RetryableLogicFunctionError);
    expect(fakeCoreApi.callRecordings.size).toBe(0);
  });

  it('should ask for a retry when Aircall does not give the transcript', async () => {
    vi.stubGlobal('fetch', async () => Response.json({}, { status: 500 }));

    await expect(deliver()).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('should refuse a transcription without a call', async () => {
    await expect(deliver({ id: 68271, call_id: 'abc' })).resolves.toMatchObject(
      {
        success: false,
      },
    );
  });
});
