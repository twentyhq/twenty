import { isDefined } from 'twenty-shared/utils';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { removeOAuthClientSecretVariables } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/remove-oauth-client-secret-variables.util';
import { type FlatConnectionProvider } from 'src/engine/metadata-modules/flat-connection-provider/types/flat-connection-provider.type';
import { type FlatConnectionProviderMaps } from 'src/engine/metadata-modules/flat-connection-provider/types/flat-connection-provider-maps.type';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';

type FlatConnectionProviderFixture = Pick<
  FlatConnectionProvider,
  'universalIdentifier' | 'applicationId' | 'oauthConfig'
>;

const buildFlatConnectionProvider = ({
  universalIdentifier,
  applicationId,
  oauthConfig,
}: FlatConnectionProviderFixture): FlatConnectionProvider => ({
  id: universalIdentifier,
  universalIdentifier,
  applicationId,
  applicationUniversalIdentifier: applicationId,
  workspaceId: 'workspace-id',
  name: universalIdentifier,
  displayName: universalIdentifier,
  logo: null,
  type: isDefined(oauthConfig) ? 'oauth' : 'api-key',
  scope: 'WORKSPACE',
  oauthConfig,
  customConfig: null,
  oauthDiscoveryConfig: null,
  identifyAccountLogicFunctionUniversalIdentifier: null,
  onConnectLogicFunctionUniversalIdentifier: null,
  onDisconnectLogicFunctionUniversalIdentifier: null,
  checkConnectionLogicFunctionUniversalIdentifier: null,
  createdAt: '2026-11-29T00:00:00.000Z',
  updatedAt: '2026-11-29T00:00:00.000Z',
});

const buildFlatConnectionProviderMaps = (
  flatConnectionProviders: FlatConnectionProviderFixture[],
): FlatConnectionProviderMaps =>
  addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: flatConnectionProviders.map(buildFlatConnectionProvider),
    flatEntityMaps: createEmptyFlatEntityMaps(),
  });

const buildOAuthConfig = ({
  clientIdVariable,
  clientSecretVariable,
}: Pick<
  NonNullable<FlatConnectionProvider['oauthConfig']>,
  'clientIdVariable' | 'clientSecretVariable'
>): FlatConnectionProvider['oauthConfig'] => ({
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
        variables: {
          PROVIDER_CLIENT_ID: 'client-id',
          PROVIDER_CLIENT_SECRET: 'client-secret',
          OTHER_CLIENT_ID: 'other-client-id',
          OTHER_CLIENT_SECRET: 'other-client-secret',
          WEBHOOK_SECRET: 'webhook-secret',
        },
        flatConnectionProviderMaps,
        applicationId: 'application-id',
      }),
    ).toEqual({
      PROVIDER_CLIENT_ID: 'client-id',
      OTHER_CLIENT_ID: 'other-client-id',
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
        variables: { SHARED_CLIENT_SECRET: 'not-a-client-secret-here' },
        flatConnectionProviderMaps,
        applicationId: 'application-id',
      }),
    ).toEqual({ SHARED_CLIENT_SECRET: 'not-a-client-secret-here' });
  });

  it('also removes client secrets the application declares but has not synced yet', () => {
    expect(
      removeOAuthClientSecretVariables({
        variables: {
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
