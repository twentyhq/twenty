import { buildEgressProxyRunParams } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/build-egress-proxy-run-params.util';

describe('buildEgressProxyRunParams', () => {
  it('sends a run through the proxy when the flag is on and its app declares hosts', () => {
    expect(
      buildEgressProxyRunParams({
        isEgressProxyEnabled: true,
        allowedOutboundHosts: ['api.example.com'],
      }),
    ).toEqual({ allowedOutboundHosts: ['api.example.com'] });
  });

  it('keeps a run direct when its app declares no hosts', () => {
    expect(
      buildEgressProxyRunParams({
        isEgressProxyEnabled: true,
        allowedOutboundHosts: null,
      }),
    ).toBeUndefined();
  });

  it('keeps a run direct when the flag is off', () => {
    expect(
      buildEgressProxyRunParams({
        isEgressProxyEnabled: false,
        allowedOutboundHosts: ['api.example.com'],
      }),
    ).toBeUndefined();
  });
});
