import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';

const CURRENT_PERIOD_END = '2027-01-01T00:00:00.000Z';

const BASE_PRODUCT_ITEM = {
  quantity: 3,
  billingProduct: {
    metadata: { planKey: 'ORGANIZATION_V2', productKey: 'BASE_PRODUCT' },
  },
};

const RESOURCE_CREDIT_ITEM = {
  quantity: 1,
  billingProduct: {
    metadata: { planKey: null, productKey: 'RESOURCE_CREDIT' },
  },
};

const importGetBillingSubscription = async () => {
  const module = await import('@/sdk/billing/get-billing-subscription');

  return module.getBillingSubscription;
};

const graphqlResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

const currentBillingSubscriptionResponse = (
  currentBillingSubscription: unknown,
) =>
  graphqlResponse({
    data: { currentWorkspace: { currentBillingSubscription } },
  });

describe('getBillingSubscription', () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('TWENTY_API_URL', 'https://api.test');
    vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', 'app-token');
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('reads the subscription of the current workspace on the metadata API', async () => {
    fetchSpy.mockResolvedValue(
      currentBillingSubscriptionResponse({
        status: 'Active',
        currentPeriodEnd: CURRENT_PERIOD_END,
        billingSubscriptionItems: [RESOURCE_CREDIT_ITEM, BASE_PRODUCT_ITEM],
      }),
    );

    const getBillingSubscription = await importGetBillingSubscription();

    await expect(getBillingSubscription()).resolves.toEqual({
      planKey: 'ORGANIZATION_V2',
      isTrialing: false,
      seats: 3,
      currentPeriodEnd: CURRENT_PERIOD_END,
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [url, requestInit] = fetchSpy.mock.calls[0];

    expect(url).toBe('https://api.test/metadata');
    expect(new Headers(requestInit?.headers).get('Authorization')).toBe(
      'Bearer app-token',
    );
    expect(JSON.parse(String(requestInit?.body)).query).toContain(
      'currentWorkspace{currentBillingSubscription{status,currentPeriodEnd,billingSubscriptionItems{quantity,billingProduct{metadata{planKey,productKey}}}}}',
    );
  });

  it('tells a trial apart', async () => {
    fetchSpy.mockResolvedValue(
      currentBillingSubscriptionResponse({
        status: 'Trialing',
        currentPeriodEnd: CURRENT_PERIOD_END,
        billingSubscriptionItems: [BASE_PRODUCT_ITEM],
      }),
    );

    const getBillingSubscription = await importGetBillingSubscription();

    await expect(getBillingSubscription()).resolves.toMatchObject({
      isTrialing: true,
    });
  });

  it('reads the plan and seats of a product on the FULL_SEAT key', async () => {
    fetchSpy.mockResolvedValue(
      currentBillingSubscriptionResponse({
        status: 'Active',
        currentPeriodEnd: CURRENT_PERIOD_END,
        billingSubscriptionItems: [
          RESOURCE_CREDIT_ITEM,
          {
            quantity: 5,
            billingProduct: {
              metadata: { planKey: 'PRO', productKey: 'FULL_SEAT' },
            },
          },
        ],
      }),
    );

    const getBillingSubscription = await importGetBillingSubscription();

    await expect(getBillingSubscription()).resolves.toMatchObject({
      planKey: 'PRO',
      seats: 5,
    });
  });

  it('reports no plan and no seats without a full seat item', async () => {
    fetchSpy.mockResolvedValue(
      currentBillingSubscriptionResponse({
        status: 'Active',
        currentPeriodEnd: CURRENT_PERIOD_END,
        billingSubscriptionItems: [RESOURCE_CREDIT_ITEM],
      }),
    );

    const getBillingSubscription = await importGetBillingSubscription();

    await expect(getBillingSubscription()).resolves.toEqual({
      planKey: null,
      isTrialing: false,
      seats: 0,
      currentPeriodEnd: CURRENT_PERIOD_END,
    });
  });

  it('returns null when the workspace has no subscription', async () => {
    fetchSpy.mockResolvedValue(currentBillingSubscriptionResponse(null));

    const getBillingSubscription = await importGetBillingSubscription();

    await expect(getBillingSubscription()).resolves.toBeNull();
  });

  it('surfaces GraphQL errors as a rejection', async () => {
    fetchSpy.mockResolvedValue(
      graphqlResponse({ errors: [{ message: 'Forbidden resource' }] }),
    );

    const getBillingSubscription = await importGetBillingSubscription();

    await expect(getBillingSubscription()).rejects.toThrow(
      /Forbidden resource/,
    );
  });

  it('rejects when the server cannot be reached', async () => {
    fetchSpy.mockRejectedValue(new TypeError('fetch failed'));

    const getBillingSubscription = await importGetBillingSubscription();

    await expect(getBillingSubscription()).rejects.toThrow('fetch failed');
  });

  it('gives up when the server does not answer within 5 seconds', async () => {
    const timeoutSpy = vi
      .spyOn(AbortSignal, 'timeout')
      .mockReturnValue(
        AbortSignal.abort(new DOMException('timed out', 'TimeoutError')),
      );

    fetchSpy.mockImplementation(async (_url, requestInit) => {
      requestInit?.signal?.throwIfAborted();

      return currentBillingSubscriptionResponse(null);
    });

    const getBillingSubscription = await importGetBillingSubscription();

    await expect(getBillingSubscription()).rejects.toThrow('timed out');
    expect(timeoutSpy).toHaveBeenCalledWith(5_000);
  });
});
