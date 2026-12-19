import { redirectToTwentyConnect } from './redirect-to-twenty-connect';

const buildRequest = () =>
  new Request('https://twenty.com/api/enterprise/reissue?trace=1', {
    method: 'POST',
    body: JSON.stringify({ subscriptionId: 'sub_1' }),
  });

describe('redirectToTwentyConnect', () => {
  const originalForwardingFlag = process.env.TWENTY_CONNECT_FORWARDING_ENABLED;
  const originalTwentyConnectUrl = process.env.TWENTY_CONNECT_URL;

  beforeEach(() => {
    process.env.TWENTY_CONNECT_FORWARDING_ENABLED = 'true';
    process.env.TWENTY_CONNECT_URL = 'https://connect.twenty.com';
  });

  afterAll(() => {
    jest.restoreAllMocks();
    process.env.TWENTY_CONNECT_FORWARDING_ENABLED = originalForwardingFlag;
    process.env.TWENTY_CONNECT_URL = originalTwentyConnectUrl;
  });

  it('should send the caller to the twenty-connect path, keeping the method and body', () => {
    const response = redirectToTwentyConnect(buildRequest());

    expect(response?.status).toBe(308);
    expect(response?.headers.get('location')).toBe(
      'https://connect.twenty.com/v1/enterprise/reissue?trace=1',
    );
  });

  it('should answer locally when forwarding is disabled', () => {
    process.env.TWENTY_CONNECT_FORWARDING_ENABLED = 'false';

    expect(redirectToTwentyConnect(buildRequest())).toBeNull();
  });

  it('should answer locally when the Twenty Connect URL is missing', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    process.env.TWENTY_CONNECT_URL = '';

    expect(redirectToTwentyConnect(buildRequest())).toBeNull();
  });
});
