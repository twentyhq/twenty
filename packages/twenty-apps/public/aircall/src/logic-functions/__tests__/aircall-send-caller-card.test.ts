import {
  AppConnectionAuthFailedError,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallSendCallerCardHandler } from 'src/logic-functions/aircall-send-caller-card';
import { fakeAircall } from 'src/logic-functions/services/__tests__/fake-aircall';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { type AircallCallerCardJob } from 'src/logic-functions/types/aircall-caller-card-job.type';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const JOB: AircallCallerCardJob = {
  connectedAccountId: 'connection-1',
  aircallCallId: '812',
  lines: [{ type: 'title', text: 'Contact info' }],
};

describe('aircallSendCallerCardHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeAircall.reset();
    fakeLogicFunctionSdk.accessTokens.set('connection-1', 'id:token');
    vi.stubGlobal('fetch', fakeAircall.fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should show the card on the call in Aircall', async () => {
    await expect(aircallSendCallerCardHandler(JOB)).resolves.toEqual({
      outcome: 'CARD_SENT',
    });

    expect(fakeAircall.insightCards).toEqual([
      { path: '/v1/calls/812/insight_cards', contents: JOB.lines },
    ]);
  });

  it('should send no second card when the queue forgot the first job', async () => {
    await aircallSendCallerCardHandler(JOB);

    await expect(aircallSendCallerCardHandler(JOB)).resolves.toEqual({
      outcome: 'SKIPPED_ALREADY_ATTEMPTED',
    });
    expect(fakeAircall.requests).toHaveLength(1);
  });

  it('should make no other attempt when Aircall fails', async () => {
    fakeAircall.failWith({ method: 'POST', status: 500 });

    await expect(aircallSendCallerCardHandler(JOB)).rejects.toMatchObject({
      name: 'AircallApiError',
    });
    await expect(aircallSendCallerCardHandler(JOB)).resolves.toEqual({
      outcome: 'SKIPPED_ALREADY_ATTEMPTED',
    });
    expect(fakeAircall.requests).toHaveLength(1);
  });

  it('should send the card on a retry when the connection could not be read', async () => {
    fakeLogicFunctionSdk.connectionAnswerDelays.push(
      Promise.reject(new Error('getConnection() failed: HTTP 503')),
    );

    await expect(aircallSendCallerCardHandler(JOB)).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(fakeAircall.requests).toEqual([]);

    await aircallSendCallerCardHandler(JOB);

    expect(fakeAircall.requests).toHaveLength(1);
  });

  it('should ask for no retry when Aircall has to be reconnected', async () => {
    fakeLogicFunctionSdk.connectionAnswerDelays.push(
      Promise.reject(new AppConnectionAuthFailedError('connection-1')),
    );

    await expect(aircallSendCallerCardHandler(JOB)).rejects.toBeInstanceOf(
      AppConnectionAuthFailedError,
    );
    expect(fakeAircall.requests).toEqual([]);
  });
});
