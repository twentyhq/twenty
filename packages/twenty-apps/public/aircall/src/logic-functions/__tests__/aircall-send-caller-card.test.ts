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
    await aircallSendCallerCardHandler(JOB);

    expect(fakeAircall.insightCards).toEqual([
      { path: '/v1/calls/812/insight_cards', contents: JOB.lines },
    ]);
  });

  it('should fail without another attempt when Aircall fails', async () => {
    fakeAircall.failWith({ method: 'POST', status: 500 });

    await expect(aircallSendCallerCardHandler(JOB)).rejects.toMatchObject({
      name: 'AircallApiError',
    });
    expect(fakeAircall.requests).toHaveLength(1);
  });
});
