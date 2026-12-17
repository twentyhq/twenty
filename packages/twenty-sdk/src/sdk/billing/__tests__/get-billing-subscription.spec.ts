import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';

import { getBillingSubscription } from '@/sdk/billing/get-billing-subscription';

const SUBSCRIPTION = {
  planKey: 'ORGANIZATION_V2',
  isTrialing: false,
  seats: 3,
  currentPeriodStart: '2026-12-01T00:00:00.000Z',
  currentPeriodEnd: '2027-01-01T00:00:00.000Z',
};

const respondWith = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe('getBillingSubscription', () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    vi.stubEnv('TWENTY_API_URL', 'https://api.test/');
    vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', 'app-token');
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fetchSpy.mockRestore();
  });

  it('reads the subscription with the application token', async () => {
    fetchSpy.mockResolvedValue(respondWith({ subscription: SUBSCRIPTION }));

    await expect(getBillingSubscription()).resolves.toEqual(SUBSCRIPTION);

    const [url, requestInit] = fetchSpy.mock.calls[0];

    expect(url).toBe('https://api.test/app/billing/subscription');
    expect(requestInit?.method).toBe('GET');
    expect(requestInit?.headers).toMatchObject({
      Authorization: 'Bearer app-token',
    });
  });

  it('returns null when the workspace has no subscription', async () => {
    fetchSpy.mockResolvedValue(respondWith({ subscription: null }));

    await expect(getBillingSubscription()).resolves.toBeNull();
  });

  it('throws when the server refuses the request', async () => {
    fetchSpy.mockResolvedValue(respondWith({}, 403));

    await expect(getBillingSubscription()).rejects.toThrow('HTTP 403');
  });

  it('throws on an unexpected response shape', async () => {
    fetchSpy.mockResolvedValue(
      respondWith({ subscription: { ...SUBSCRIPTION, seats: '3' } }),
    );

    await expect(getBillingSubscription()).rejects.toThrow(
      'unexpected response shape',
    );
  });

  it('throws without the runtime env vars', async () => {
    vi.stubEnv('TWENTY_API_URL', '');

    await expect(getBillingSubscription()).rejects.toThrow(
      'requires the app runtime env vars',
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
