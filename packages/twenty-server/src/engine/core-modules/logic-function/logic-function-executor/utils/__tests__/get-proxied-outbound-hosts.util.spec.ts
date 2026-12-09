import { getProxiedOutboundHosts } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/get-proxied-outbound-hosts.util';

describe('getProxiedOutboundHosts', () => {
  it('sends a run through the proxy when the flag is on and its app declares hosts', () => {
    expect(
      getProxiedOutboundHosts({
        isEgressProxyEnabled: true,
        allowedOutboundHosts: ['api.example.com'],
      }),
    ).toEqual(['api.example.com']);
  });

  it('keeps a run direct when its app declares no hosts', () => {
    expect(
      getProxiedOutboundHosts({
        isEgressProxyEnabled: true,
        allowedOutboundHosts: null,
      }),
    ).toBeUndefined();
  });

  it('keeps a run direct when the flag is off', () => {
    expect(
      getProxiedOutboundHosts({
        isEgressProxyEnabled: false,
        allowedOutboundHosts: ['api.example.com'],
      }),
    ).toBeUndefined();
  });
});
