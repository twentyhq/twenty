import { forwardToTwentyConnect } from './forward-to-twenty-connect';

const buildRequest = () =>
  new Request('https://twenty.com/api/enterprise/validate?trace=1', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ enterpriseKey: 'key' }),
  });

describe('forwardToTwentyConnect', () => {
  const originalForwardingFlag = process.env.TWENTY_CONNECT_FORWARDING_ENABLED;
  const originalTwentyConnectUrl = process.env.TWENTY_CONNECT_URL;
  const originalOriginSecret = process.env.TWENTY_CONNECT_ORIGIN_SECRET;
  const connectFetch = jest.spyOn(globalThis, 'fetch');

  const getForwardedRequest = (): Request => {
    const [forwardedRequest] = connectFetch.mock.calls[0];

    if (!(forwardedRequest instanceof Request)) {
      throw new Error('Expected fetch to be called with a Request');
    }

    return forwardedRequest;
  };

  beforeEach(() => {
    connectFetch.mockReset();
    process.env.TWENTY_CONNECT_FORWARDING_ENABLED = 'true';
    process.env.TWENTY_CONNECT_URL = 'https://connect.twenty.com';
    process.env.TWENTY_CONNECT_ORIGIN_SECRET = 'origin-secret';
  });

  afterAll(() => {
    jest.restoreAllMocks();
    process.env.TWENTY_CONNECT_FORWARDING_ENABLED = originalForwardingFlag;
    process.env.TWENTY_CONNECT_URL = originalTwentyConnectUrl;
    process.env.TWENTY_CONNECT_ORIGIN_SECRET = originalOriginSecret;
  });

  it('should forward to the twenty-connect enterprise path with method, headers, query and body', async () => {
    connectFetch.mockResolvedValue(Response.json({ validityToken: 'token' }));

    const response = await forwardToTwentyConnect(buildRequest());

    expect(await response?.json()).toEqual({ validityToken: 'token' });
    expect(connectFetch).toHaveBeenCalledTimes(1);

    const forwardedRequest = getForwardedRequest();
    const [, init] = connectFetch.mock.calls[0];

    expect(forwardedRequest.url).toBe(
      'https://connect.twenty.com/v1/enterprise/validate?trace=1',
    );
    expect(forwardedRequest.method).toBe('POST');
    expect(forwardedRequest.headers.get('content-type')).toBe(
      'application/json',
    );
    expect(await forwardedRequest.json()).toEqual({ enterpriseKey: 'key' });
    expect(init?.redirect).toBe('manual');
  });

  it('should send the origin secret in place of one supplied by the caller', async () => {
    connectFetch.mockResolvedValue(new Response('ok'));

    await forwardToTwentyConnect(
      new Request('https://twenty.com/api/enterprise/status', {
        headers: { 'x-twenty-connect-origin-secret': 'forged' },
      }),
    );

    expect(
      getForwardedRequest().headers.get('x-twenty-connect-origin-secret'),
    ).toBe('origin-secret');
  });

  it('should forward without the origin secret header, and log it, when none is configured', async () => {
    const consoleError = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    process.env.TWENTY_CONNECT_ORIGIN_SECRET = '';
    connectFetch.mockResolvedValue(new Response('ok'));

    await forwardToTwentyConnect(buildRequest());

    expect(
      getForwardedRequest().headers.has('x-twenty-connect-origin-secret'),
    ).toBe(false);
    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining('TWENTY_CONNECT_ORIGIN_SECRET is missing'),
    );
  });

  it('should answer locally when forwarding is disabled', async () => {
    process.env.TWENTY_CONNECT_FORWARDING_ENABLED = 'false';

    await expect(forwardToTwentyConnect(buildRequest())).resolves.toBeNull();
    expect(connectFetch).not.toHaveBeenCalled();
  });

  it('should answer locally, with the body still available, when the Twenty Connect URL is missing', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    process.env.TWENTY_CONNECT_URL = '';

    const request = buildRequest();

    await expect(forwardToTwentyConnect(request)).resolves.toBeNull();
    expect(connectFetch).not.toHaveBeenCalled();
    expect(await request.json()).toEqual({ enterpriseKey: 'key' });
  });

  it('should preserve the raw webhook body and Stripe signature without processing it twice', async () => {
    const rawBody = '{ "type": "checkout.session.completed", "data": "é" }\n';
    const stripeSignature = 't=123,v1=test-signature';

    connectFetch.mockResolvedValue(new Response('ok'));

    const response = await forwardToTwentyConnect(
      new Request('https://twenty.com/api/enterprise/stripe-webhook', {
        method: 'POST',
        headers: { 'stripe-signature': stripeSignature },
        body: rawBody,
      }),
    );

    expect(await response?.text()).toBe('ok');
    expect(connectFetch).toHaveBeenCalledTimes(1);

    const forwardedRequest = getForwardedRequest();

    expect(forwardedRequest.url).toBe(
      'https://connect.twenty.com/v1/enterprise/stripe-webhook',
    );
    expect(forwardedRequest.headers.get('stripe-signature')).toBe(
      stripeSignature,
    );
    expect(Buffer.from(await forwardedRequest.arrayBuffer())).toEqual(
      Buffer.from(rawBody),
    );
  });

  it('should propagate forwarding errors without falling through to local processing', async () => {
    const error = new Error('Connect unavailable');

    connectFetch.mockRejectedValue(error);

    await expect(forwardToTwentyConnect(buildRequest())).rejects.toBe(error);
    expect(connectFetch).toHaveBeenCalledTimes(1);
  });
});
