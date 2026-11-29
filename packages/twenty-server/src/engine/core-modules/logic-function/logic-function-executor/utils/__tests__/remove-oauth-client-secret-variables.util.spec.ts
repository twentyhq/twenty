import { removeOAuthClientSecretVariables } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/remove-oauth-client-secret-variables.util';
import { type FlatConnectionProvider } from 'src/engine/metadata-modules/flat-connection-provider/types/flat-connection-provider.type';
import { type FlatConnectionProviderMaps } from 'src/engine/metadata-modules/flat-connection-provider/types/flat-connection-provider-maps.type';

const buildFlatConnectionProviderMaps = (
  flatConnectionProviders: Pick<
    FlatConnectionProvider,
    'universalIdentifier' | 'applicationId' | 'oauthConfig'
  >[],
): FlatConnectionProviderMaps =>
  ({
    byUniversalIdentifier: Object.fromEntries(
      flatConnectionProviders.map((flatConnectionProvider) => [
        flatConnectionProvider.universalIdentifier,
        flatConnectionProvider,
      ]),
    ),
    universalIdentifiersByApplicationId: flatConnectionProviders.reduce<
      Record<string, string[]>
    >(
      (universalIdentifiersByApplicationId, flatConnectionProvider) => ({
        ...universalIdentifiersByApplicationId,
        [flatConnectionProvider.applicationId]: [
          ...(universalIdentifiersByApplicationId[
            flatConnectionProvider.applicationId
          ] ?? []),
          flatConnectionProvider.universalIdentifier,
        ],
      }),
      {},
    ),
  }) as unknown as FlatConnectionProviderMaps;

const buildOAuthConfig = ({
  clientIdVariable,
  clientSecretVariable,
}: {
  clientIdVariable: string;
  clientSecretVariable: string;
}): FlatConnectionProvider['oauthConfig'] => ({
  authorizationEndpoint: 'https://provider.test/authorize',
  tokenEndpoint: 'https://provider.test/token',
  revokeEndpoint: null,
  scopes: [],
  clientIdVariable,
  clientSecretVariable,
  authorizationParams: null,
  tokenRequestContentType: 'form-urlencoded',
  usePkce: true,
});

describe('removeOAuthClientSecretVariables', () => {
  it('removes the client secret of every OAuth provider of the application and keeps its client ID', () => {
    const flatConnectionProviderMaps = buildFlatConnectionProviderMaps([
      {
        universalIdentifier: 'workspace-connection',
        applicationId: 'application-id',
        oauthConfig: buildOAuthConfig({
          clientIdVariable: 'PROVIDER_CLIENT_ID',
          clientSecretVariable: 'PROVIDER_CLIENT_SECRET',
        }),
      },
      {
        universalIdentifier: 'user-connection',
        applicationId: 'application-id',
        oauthConfig: buildOAuthConfig({
          clientIdVariable: 'OTHER_CLIENT_ID',
          clientSecretVariable: 'OTHER_CLIENT_SECRET',
        }),
      },
      {
        universalIdentifier: 'api-key-connection',
        applicationId: 'application-id',
        oauthConfig: null,
      },
    ]);

    expect(
      removeOAuthClientSecretVariables({
        serverVariables: {
          PROVIDER_CLIENT_ID: 'client-id',
          PROVIDER_CLIENT_SECRET: 'client-secret',
          OTHER_CLIENT_SECRET: 'other-client-secret',
          WEBHOOK_SECRET: 'webhook-secret',
        },
        flatConnectionProviderMaps,
        applicationId: 'application-id',
      }),
    ).toEqual({
      PROVIDER_CLIENT_ID: 'client-id',
      WEBHOOK_SECRET: 'webhook-secret',
    });
  });

  it("ignores another application's OAuth providers", () => {
    const flatConnectionProviderMaps = buildFlatConnectionProviderMaps([
      {
        universalIdentifier: 'other-application-connection',
        applicationId: 'other-application-id',
        oauthConfig: buildOAuthConfig({
          clientIdVariable: 'SHARED_CLIENT_ID',
          clientSecretVariable: 'SHARED_CLIENT_SECRET',
        }),
      },
    ]);

    expect(
      removeOAuthClientSecretVariables({
        serverVariables: { SHARED_CLIENT_SECRET: 'not-a-client-secret-here' },
        flatConnectionProviderMaps,
        applicationId: 'application-id',
      }),
    ).toEqual({ SHARED_CLIENT_SECRET: 'not-a-client-secret-here' });
  });

  it('also removes client secrets the application declares but has not synced yet', () => {
    expect(
      removeOAuthClientSecretVariables({
        serverVariables: {
          UPCOMING_CLIENT_ID: 'upcoming-client-id',
          UPCOMING_CLIENT_SECRET: 'upcoming-client-secret',
        },
        flatConnectionProviderMaps: buildFlatConnectionProviderMaps([]),
        applicationId: 'application-id',
        additionalClientSecretVariableNames: ['UPCOMING_CLIENT_SECRET'],
      }),
    ).toEqual({ UPCOMING_CLIENT_ID: 'upcoming-client-id' });
  });
});
