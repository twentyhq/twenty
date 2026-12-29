import { findOAuthClientLogoPath } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/find-oauth-client-logo-path.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';

const SELF_REGISTERED_CLIENT = {
  universalIdentifier: '2b1f0d5e-6f0f-4f0e-9a43-0f6b3c1f2a10',
  sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
  ownerWorkspaceId: null,
  createdByUserId: null,
  oAuthClientSecretHash: null,
  oAuthClientId: '4c3e1a7b-5d2f-4e8a-9b6c-1f0a2d3e4b5c',
  oAuthRedirectUris: ['https://claude.ai/api/mcp/auth_callback'],
};

describe('findOAuthClientLogoPath', () => {
  it('should return the store card logo of a verified client whatever its callbacks', () => {
    expect(
      findOAuthClientLogoPath({
        ...SELF_REGISTERED_CLIENT,
        oAuthClientId: 'https://claude.ai/oauth/claude-code-client-metadata',
        oAuthRedirectUris: ['http://localhost/callback'],
      }),
    ).toBe('/images/oauth-clients/claude.webp');
  });

  it('should return the logo of the known host a self-registered client redirects to', () => {
    expect(findOAuthClientLogoPath(SELF_REGISTERED_CLIENT)).toBe(
      '/images/oauth-clients/claude.webp',
    );
  });

  it('should accept several hosts of one brand', () => {
    expect(
      findOAuthClientLogoPath({
        ...SELF_REGISTERED_CLIENT,
        oAuthRedirectUris: [
          'https://claude.ai/api/mcp/auth_callback',
          'https://claude.com/api/mcp/auth_callback',
        ],
      }),
    ).toBe('/images/oauth-clients/claude.webp');
  });

  it.each([
    ['a custom scheme on a known host', ['vscode://claude.ai/callback']],
    ['a loopback callback', ['http://localhost:4321/callback']],
    [
      'a known host next to an unknown one',
      ['https://claude.ai/api/mcp/auth_callback', 'https://acme.dev/callback'],
    ],
    [
      'the hosts of two brands',
      ['https://claude.ai/callback', 'https://chatgpt.com/callback'],
    ],
    ['no callback', []],
  ])('should return nothing for %s', (_, oAuthRedirectUris) => {
    expect(
      findOAuthClientLogoPath({ ...SELF_REGISTERED_CLIENT, oAuthRedirectUris }),
    ).toBeUndefined();
  });

  it('should return nothing for an application that ships code', () => {
    expect(
      findOAuthClientLogoPath({
        ...SELF_REGISTERED_CLIENT,
        sourceType: ApplicationRegistrationSourceType.NPM,
      }),
    ).toBeUndefined();
  });
});
