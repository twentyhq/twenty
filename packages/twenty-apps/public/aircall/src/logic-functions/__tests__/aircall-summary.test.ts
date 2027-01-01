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

const deliver = (data: object = { id: 974, call_id: 812 }) =>
  aircallWebhookHandler({
    queryStringParameters: { connectionId: 'connection-1', setupId: 'setup-1' },
    body: { event: 'summary.created', token: TOKEN, data },
  });

describe('aircallWebhookHandler with a summary', () => {
  beforeEach(() => {
    fakeCoreApi.reset();
    fakeCoreApi.calls.set(
      CALL_ID,
      Object.assign(
        { id: CALL_ID },
        { title: 'Call with Gary Jennings', direction: 'INBOUND' },
      ),
    );
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.values.set('aircall-webhook:connection-1:setup-1', {
      webhookId: 'webhook-1',
      token: TOKEN,
    });
    fakeLogicFunctionSdk.accessTokens.set('connection-1', 'id:token');
    vi.stubEnv('APPLICATION_ID', 'aircall-application');
    vi.stubGlobal('fetch', async () =>
      Response.json({ summary: { content: 'Gary asked for a **quote**.' } }),
    );
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('should add the summary to the recording and keep its transcript', async () => {
    const transcript = [{ participant: { name: 'John Doe' }, words: [] }];

    fakeCoreApi.callRecordings.set(
      RECORDING_ID,
      Object.assign({ id: RECORDING_ID }, { transcript }),
    );

    await expect(deliver()).resolves.toEqual({
      success: true,
      callId: '812',
      outcome: 'SUMMARY_SAVED',
    });
    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toMatchObject({
      transcript,
      summary: { blocknote: null, markdown: 'Gary asked for a **quote**.' },
    });
  });

  it('should save the summary when the recording does not exist yet', async () => {
    await deliver();

    expect(fakeCoreApi.callRecordings.get(RECORDING_ID)).toMatchObject({
      callId: CALL_ID,
      summary: { markdown: 'Gary asked for a **quote**.' },
    });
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

  it('should accept a call id that Aircall sends as text', async () => {
    await expect(deliver({ id: 974, call_id: '812' })).resolves.toMatchObject({
      callId: '812',
      outcome: 'SUMMARY_SAVED',
    });
  });

  it('should ask for a retry when Aircall answers without a summary', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ summary: {} }));

    await expect(deliver()).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('should refuse a summary without a call', async () => {
    await expect(deliver({ id: 974 })).resolves.toMatchObject({
      success: false,
    });
  });
});
