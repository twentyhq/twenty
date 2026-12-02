import { resolveLogicFunctionApiUrl } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/resolve-logic-function-api-url.util';

describe('resolveLogicFunctionApiUrl', () => {
  it("uses the workspace's domain when this server serves the frontend", () => {
    expect(
      resolveLogicFunctionApiUrl({
        serverUrl: 'https://api.twenty.com',
        workspaceUrl: 'https://crm.acme.com/',
        isFrontendServedByServer: true,
      }),
    ).toBe('https://crm.acme.com');
  });

  it('keeps the server URL when the frontend is served elsewhere', () => {
    expect(
      resolveLogicFunctionApiUrl({
        serverUrl: 'https://api.twenty.com',
        workspaceUrl: 'https://acme.twenty.com/',
        isFrontendServedByServer: false,
      }),
    ).toBe('https://api.twenty.com');
  });

  it('keeps the server URL when the workspace is not found', () => {
    expect(
      resolveLogicFunctionApiUrl({
        serverUrl: 'https://api.twenty.com',
        workspaceUrl: undefined,
        isFrontendServedByServer: true,
      }),
    ).toBe('https://api.twenty.com');
  });
});
