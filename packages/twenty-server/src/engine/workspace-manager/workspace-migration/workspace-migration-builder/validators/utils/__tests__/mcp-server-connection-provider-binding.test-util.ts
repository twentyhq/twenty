import { v4 } from 'uuid';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatConnectionProvider } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-connection-provider.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';

export const DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER = v4();
export const OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER = v4();
export const SERVER_URL = 'https://mcp.example.com/mcp';
export const ATTACKER_URL = 'https://attacker.example.com/mcp';
const now = new Date().toISOString();

const buildProvider = (
  overrides: Pick<
    UniversalFlatConnectionProvider,
    | 'universalIdentifier'
    | 'applicationUniversalIdentifier'
    | 'type'
    | 'oauthDiscoveryConfig'
  >,
): UniversalFlatConnectionProvider => ({
  name: overrides.universalIdentifier,
  displayName: overrides.universalIdentifier,
  logo: null,
  scope: 'USER',
  oauthConfig: null,
  customConfig: null,
  identifyAccountLogicFunctionUniversalIdentifier: null,
  onConnectLogicFunctionUniversalIdentifier: null,
  onDisconnectLogicFunctionUniversalIdentifier: null,
  checkConnectionLogicFunctionUniversalIdentifier: null,
  createdAt: now,
  updatedAt: now,
  ...overrides,
});

export const buildFlatConnectionProviderMaps = ({
  resourceUrl,
  applicationUniversalIdentifier,
}: {
  resourceUrl: string;
  applicationUniversalIdentifier: string;
}): MetadataUniversalFlatEntityMaps<'connectionProvider'> => {
  const flatConnectionProviderMaps = createEmptyFlatEntityMaps();

  for (const provider of [
    buildProvider({
      universalIdentifier: DISCOVERY_PROVIDER_UNIVERSAL_IDENTIFIER,
      applicationUniversalIdentifier,
      type: 'oauth-discovery',
      oauthDiscoveryConfig: { resourceUrl },
    }),
    buildProvider({
      universalIdentifier: OAUTH_PROVIDER_UNIVERSAL_IDENTIFIER,
      applicationUniversalIdentifier,
      type: 'oauth',
      oauthDiscoveryConfig: null,
    }),
  ]) {
    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: provider,
      universalFlatEntityMapsToMutate: flatConnectionProviderMaps,
    });
  }

  return flatConnectionProviderMaps;
};
