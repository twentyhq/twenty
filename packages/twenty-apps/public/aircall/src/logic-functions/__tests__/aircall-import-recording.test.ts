import {
  RetryableLogicFunctionError,
  uploadOrThrow,
} from 'twenty-sdk/logic-function';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallImportRecordingHandler } from 'src/logic-functions/aircall-import-recording';
import { fakeCoreApi } from 'src/logic-functions/services/__tests__/fake-core-api-client';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { computeTwentyCallRecordingId } from 'src/logic-functions/utils/compute-twenty-call-recording-id.util';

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
const RECORDING_ID = computeTwentyCallRecordingId('812');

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
    fakeCoreApi.callRecordings.set(RECORDING_ID, { id: RECORDING_ID });
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.accessTokens.set('connection-1', 'id:token');
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    { name: 'recording', call: { recording: AUDIO_URL, voicemail: null } },
    { name: 'voicemail', call: { recording: null, voicemail: AUDIO_URL } },
  ])('should save the $name of a call once', async ({ call }) => {
    stubAircall({ call });

    await expect(importRecording()).resolves.toEqual({ outcome: 'IMPORTED' });
    await expect(importRecording()).resolves.toEqual({
      outcome: 'ALREADY_IMPORTED',
    });

    expect(uploadOrThrow).toHaveBeenCalledOnce();
    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toEqual({
      id: RECORDING_ID,
      audio: [{ fileId: 'file-1', label: 'recording.mp3' }],
    });
  });

  it('should save nothing when the recording was deleted in Twenty', async () => {
    fakeCoreApi.callRecordings.set(RECORDING_ID, {
      id: RECORDING_ID,
      deletedAt: '2026-12-24T10:00:00.000Z',
    });

    await expect(importRecording()).resolves.toEqual({
      outcome: 'RECORDING_DELETED',
    });
  });

  it('should save nothing when the audio was deleted in Aircall', async () => {
    stubAircall({ call: { recording: null, voicemail: null } });

    await expect(importRecording()).resolves.toEqual({
      outcome: 'NO_AUDIO',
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
    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toEqual({
      id: RECORDING_ID,
    });
  });
});
