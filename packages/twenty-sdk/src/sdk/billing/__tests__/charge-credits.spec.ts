import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';

import { chargeCredits } from '@/sdk/billing/charge-credits';

const readChargeBody = (fetchSpy: MockInstance<typeof fetch>): unknown =>
  JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));

describe('chargeCredits', () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    vi.stubEnv('TWENTY_API_URL', 'https://api.test');
    vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', 'app-token');
    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 201 }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('sends no amount for an operation charged at the amount set for it', async () => {
    await chargeCredits({ operation: 'recordMeeting', quantity: 12 });

    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(
      'https://api.test/app/billing/charge',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(readChargeBody(fetchSpy)).toEqual({
      operation: 'recordMeeting',
      quantity: 12,
    });
  });

  it('sends the amount the application computed itself', async () => {
    await chargeCredits({
      operation: 'recordMeeting',
      creditsUsedMicro: 250_000,
    });

    expect(readChargeBody(fetchSpy)).toEqual({
      operation: 'recordMeeting',
      creditsUsedMicro: 250_000,
      quantity: 1,
    });
  });

  it('does not throw when the charge is refused', async () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    fetchSpy.mockResolvedValue(
      new Response('Billable operation "recordMeeting" has no amount set', {
        status: 400,
        statusText: 'Bad Request',
      }),
    );

    await expect(
      chargeCredits({ operation: 'recordMeeting' }),
    ).resolves.toBeUndefined();
    expect(consoleErrorSpy).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('has no amount set'),
    );
  });
});
