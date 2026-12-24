import {
  RetryableLogicFunctionError,
  uploadOrThrow,
} from 'twenty-sdk/logic-function';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallImportRecordingHandler } from 'src/logic-functions/aircall-import-recording';
import { fakeCoreApi } from 'src/logic-functions/services/__tests__/fake-core-api-client';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { computeTwentyCallId } from 'src/logic-functions/utils/compute-twenty-call-id.util';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
    uploadOrThrow: vi.fn(),
  };
});

vi.mock('twenty-client-sdk/core', async () => {
  const { fakeCoreApi: fakeApi } =
    await import('src/logic-functions/services/__tests__/fake-core-api-client');

  return fakeApi.module;
});

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class {
    mutation = async () => ({
      createFileUpload: {
        fileId: 'file-1',
        uploadUrl: 'https://files.example.com/file-1',
        contentType: 'audio/mpeg',
      },
      completeFileUpload: { id: 'file-1' },
    });
  },
}));

const AUDIO_URL = 'https://assets.aircall.io/812.mp3';
const CALL_ID = computeTwentyCallId('812');
const TWENTY_CALL = {
  id: CALL_ID,
  title: 'Call with Gary Jennings',
  startedAt: '2020-03-23T21:16:39.000Z',
  endedAt: '2020-03-23T21:16:50.000Z',
};

const stubAircall = ({
  call,
  audio = new Response('audio', { headers: { 'content-length': '5' } }),
}: {
  call: { recording: string | null; voicemail: string | null };
  audio?: Response;
}) =>
  vi.stubGlobal('fetch', async (url: string) =>
    url === AUDIO_URL ? audio : Response.json({ call }),
  );

const importRecording = () =>
  aircallImportRecordingHandler({
    connectedAccountId: 'connection-1',
    aircallCallId: '812',
  });

describe('aircallImportRecordingHandler', () => {
  beforeEach(() => {
    fakeCoreApi.reset();
    fakeCoreApi.calls.set(CALL_ID, TWENTY_CALL);
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.accessTokens.set('connection-1', 'id:token');
    vi.stubEnv('APPLICATION_ID', 'aircall-application');
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    { name: 'recording', call: { recording: AUDIO_URL, voicemail: null } },
    { name: 'voicemail', call: { recording: null, voicemail: AUDIO_URL } },
  ])('should save the $name of a call once', async ({ call }) => {
    stubAircall({ call });

    await expect(importRecording()).resolves.toEqual({ outcome: 'SAVED' });
    await expect(importRecording()).resolves.toEqual({
      outcome: 'ALREADY_SAVED',
    });

    expect(uploadOrThrow).toHaveBeenCalledOnce();
    expect([...fakeCoreApi.callRecordings.values()]).toEqual([
      {
        id: expect.any(String),
        applicationId: 'aircall-application',
        callId: CALL_ID,
        title: 'Call with Gary Jennings',
        startedAt: '2020-03-23T21:16:39.000Z',
        endedAt: '2020-03-23T21:16:50.000Z',
        status: 'COMPLETED',
        externalRecordingId: '812',
        audio: [{ fileId: 'file-1', label: 'recording.mp3' }],
      },
    ]);
  });

  it('should save nothing when the call was deleted in Twenty', async () => {
    fakeCoreApi.calls.set(CALL_ID, {
      ...TWENTY_CALL,
      deletedAt: '2026-12-24T10:00:00.000Z',
    });

    await expect(importRecording()).resolves.toEqual({
      outcome: 'SKIPPED_DELETED',
    });
  });

  it('should save nothing when the audio was deleted in Aircall', async () => {
    stubAircall({ call: { recording: null, voicemail: null } });

    await expect(importRecording()).resolves.toEqual({
      outcome: 'NOT_IN_AIRCALL',
    });
  });

  it.each([
    { name: 'fails', audio: new Response('expired', { status: 403 }) },
    { name: 'has no size', audio: new Response('audio') },
  ])('should ask for a retry when the download $name', async ({ audio }) => {
    stubAircall({ call: { recording: AUDIO_URL, voicemail: null }, audio });

    await expect(importRecording()).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(fakeCoreApi.callRecordings.size).toBe(0);
  });
});
