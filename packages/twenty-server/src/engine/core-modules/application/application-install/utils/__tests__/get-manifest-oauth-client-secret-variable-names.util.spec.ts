import { getManifestOAuthClientSecretVariableNames } from 'src/engine/core-modules/application/application-install/utils/get-manifest-oauth-client-secret-variable-names.util';

describe('getManifestOAuthClientSecretVariableNames', () => {
  it("returns the client secret variable of each of the manifest's OAuth providers", () => {
    expect(
      getManifestOAuthClientSecretVariableNames({
        connectionProviders: [
          {
            universalIdentifier: 'github-provider',
            name: 'github',
            displayName: 'GitHub',
            type: 'oauth',
            oauth: {
              authorizationEndpoint: 'https://github.com/login/oauth/authorize',
              tokenEndpoint: 'https://github.com/login/oauth/access_token',
              scopes: [],
              clientIdVariable: 'GITHUB_CLIENT_ID',
              clientSecretVariable: 'GITHUB_CLIENT_SECRET',
            },
          },
          {
            universalIdentifier: 'linear-provider',
            name: 'linear',
            displayName: 'Linear',
            type: 'api-key',
          },
        ],
      }),
    ).toEqual(['GITHUB_CLIENT_SECRET']);
  });

  it('returns nothing for a manifest without connection providers', () => {
    expect(getManifestOAuthClientSecretVariableNames({})).toEqual([]);
  });
});
