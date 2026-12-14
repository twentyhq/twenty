import { resolveAPIsOAuthCallbackBinding } from 'src/engine/core-modules/auth/utils/resolve-apis-oauth-callback-binding.util';

const SERVER_URL = 'https://api.twenty.com';
const WORKSPACE_CALLBACK_URL = new URL(
  'https://acme.twenty.com/auth/google-apis/get-access-token?code=abc&state=xyz',
);

describe('resolveAPIsOAuthCallbackBinding', () => {
  it('binds a callback carrying the nonce of the flow', () => {
    expect(
      resolveAPIsOAuthCallbackBinding({
        browserNonces: ['other-nonce', 'flow-nonce'],
        expectedBrowserNonce: 'flow-nonce',
        requestHost: 'acme.twenty.com',
        serverUrl: SERVER_URL,
        workspaceCallbackUrl: WORKSPACE_CALLBACK_URL,
      }),
    ).toEqual({ type: 'bound' });
  });

  it('binds on the server host when the flow started there', () => {
    expect(
      resolveAPIsOAuthCallbackBinding({
        browserNonces: ['flow-nonce'],
        expectedBrowserNonce: 'flow-nonce',
        requestHost: 'api.twenty.com',
        serverUrl: SERVER_URL,
        workspaceCallbackUrl: WORKSPACE_CALLBACK_URL,
      }),
    ).toEqual({ type: 'bound' });
  });

  it('refuses a callback without a nonce on the workspace host', () => {
    expect(
      resolveAPIsOAuthCallbackBinding({
        browserNonces: [],
        expectedBrowserNonce: 'flow-nonce',
        requestHost: 'acme.twenty.com',
        serverUrl: SERVER_URL,
        workspaceCallbackUrl: WORKSPACE_CALLBACK_URL,
      }),
    ).toEqual({ type: 'refused' });
  });

  it('refuses a callback carrying only another flow nonce', () => {
    expect(
      resolveAPIsOAuthCallbackBinding({
        browserNonces: ['attacker-nonce'],
        expectedBrowserNonce: 'flow-nonce',
        requestHost: 'acme.twenty.com',
        serverUrl: SERVER_URL,
        workspaceCallbackUrl: WORKSPACE_CALLBACK_URL,
      }),
    ).toEqual({ type: 'refused' });
  });

  it('sends a server host callback without the nonce to the workspace host', () => {
    expect(
      resolveAPIsOAuthCallbackBinding({
        browserNonces: ['attacker-nonce'],
        expectedBrowserNonce: 'flow-nonce',
        requestHost: 'api.twenty.com',
        serverUrl: SERVER_URL,
        workspaceCallbackUrl: WORKSPACE_CALLBACK_URL,
      }),
    ).toEqual({
      type: 'redirect',
      url: WORKSPACE_CALLBACK_URL.toString(),
    });
  });

  it('refuses a callback without the nonce when the workspace is served on the server host', () => {
    expect(
      resolveAPIsOAuthCallbackBinding({
        browserNonces: [],
        expectedBrowserNonce: 'flow-nonce',
        requestHost: 'crm.example.com',
        serverUrl: 'https://crm.example.com',
        workspaceCallbackUrl: new URL(
          'https://crm.example.com/auth/microsoft-apis/get-access-token?code=abc&state=xyz',
        ),
      }),
    ).toEqual({ type: 'refused' });
  });
});
