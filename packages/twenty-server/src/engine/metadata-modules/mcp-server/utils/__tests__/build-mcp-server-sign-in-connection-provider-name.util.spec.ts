import { buildMcpServerSignInConnectionProviderName } from 'src/engine/metadata-modules/mcp-server/utils/build-mcp-server-sign-in-connection-provider-name.util';

describe('buildMcpServerSignInConnectionProviderName', () => {
  it('distinguishes providers with the same UUIDv7 timestamp', () => {
    const names = [
      '017f22e2-79b0-7cc3-98c4-dc0c0c07398f',
      '017f22e2-79b0-7cc3-98c4-e12231647fc1',
    ].map((connectionProviderId) =>
      buildMcpServerSignInConnectionProviderName({
        mcpServerName: 'example',
        connectionProviderId,
      }),
    );

    expect(names[0]).not.toBe(names[1]);
  });
});
