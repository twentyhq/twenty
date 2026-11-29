import { type Manifest } from 'twenty-shared/application';

import { getManifestOAuthClientSecretVariableNames } from 'src/engine/core-modules/application/application-install/utils/get-manifest-oauth-client-secret-variable-names.util';

const buildManifest = (
  connectionProviders: Manifest['connectionProviders'],
): Manifest => ({ connectionProviders }) as Manifest;

describe('getManifestOAuthClientSecretVariableNames', () => {
  it("returns the client secret variable of each of the manifest's OAuth providers", () => {
    expect(
      getManifestOAuthClientSecretVariableNames(
        buildManifest([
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
        ] as Manifest['connectionProviders']),
      ),
    ).toEqual(['GITHUB_CLIENT_SECRET']);
  });

  it('returns nothing for a manifest without connection providers', () => {
    expect(
      getManifestOAuthClientSecretVariableNames(buildManifest(undefined)),
    ).toEqual([]);
  });
});
