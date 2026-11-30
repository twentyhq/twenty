import { buildAllowedOutboundHosts } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/build-allowed-outbound-hosts.util';

describe('buildAllowedOutboundHosts', () => {
  it('leaves outbound traffic unrestricted for an app that declares no hosts', () => {
    expect(
      buildAllowedOutboundHosts({
        declaredAllowedOutboundHosts: null,
        twentyUrls: ['https://api.twenty.com'],
      }),
    ).toBeNull();
  });

  it("adds Twenty's own hosts to the declared ones", () => {
    expect(
      buildAllowedOutboundHosts({
        declaredAllowedOutboundHosts: ['us-west-2.recall.ai'],
        twentyUrls: [
          'https://api.twenty.com',
          'http://twenty-server:3000',
          'https://api.twenty.com/s/functions',
          undefined,
          '',
        ],
      }),
    ).toEqual(['us-west-2.recall.ai', 'api.twenty.com', 'twenty-server']);
  });

  it('adds an IPv6 Twenty host without its brackets, as the guard compares it', () => {
    expect(
      buildAllowedOutboundHosts({
        declaredAllowedOutboundHosts: [],
        twentyUrls: ['http://[::1]:3000'],
      }),
    ).toEqual(['::1']);
  });

  it('adds the presigned storage host, which file downloads redirect to', () => {
    expect(
      buildAllowedOutboundHosts({
        declaredAllowedOutboundHosts: ['us-west-2.recall.ai'],
        twentyUrls: [
          'https://api.twenty.com',
          'https://s3.eu-west-3.amazonaws.com/my-bucket/outbound-host-probe?X-Amz-Signature=signature',
        ],
      }),
    ).toEqual([
      'us-west-2.recall.ai',
      'api.twenty.com',
      's3.eu-west-3.amazonaws.com',
    ]);
  });

  it('allows only Twenty when the app declares an empty list', () => {
    expect(
      buildAllowedOutboundHosts({
        declaredAllowedOutboundHosts: [],
        twentyUrls: ['https://api.twenty.com'],
      }),
    ).toEqual(['api.twenty.com']);
  });
});
