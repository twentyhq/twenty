import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { ConnectionProviderExceptionCode } from 'src/engine/core-modules/application/connection-provider/connection-provider-exception-code.enum';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type UniversalFlatConnectionProvider } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-connection-provider.type';

type OAuthDiscoveryConfig =
  UniversalFlatConnectionProvider['oauthDiscoveryConfig'];

export const getConnectionProviderResourceUrlChangeErrors = ({
  existingOAuthDiscoveryConfig,
  nextOAuthDiscoveryConfig,
}: {
  existingOAuthDiscoveryConfig: OAuthDiscoveryConfig;
  nextOAuthDiscoveryConfig: OAuthDiscoveryConfig | undefined;
}): FlatEntityValidationError<ConnectionProviderExceptionCode>[] => {
  if (
    !isDefined(existingOAuthDiscoveryConfig) ||
    !isDefined(nextOAuthDiscoveryConfig)
  ) {
    return [];
  }

  if (
    existingOAuthDiscoveryConfig.resourceUrl ===
    nextOAuthDiscoveryConfig.resourceUrl
  ) {
    return [];
  }

  return [
    {
      code: ConnectionProviderExceptionCode.INVALID_CONNECTION_PROVIDER_INPUT,
      message: t`Connection provider oauthDiscoveryConfig.resourceUrl cannot be changed after creation: declare a new connection provider with a new universalIdentifier`,
      userFriendlyMessage: msg`Connection provider resource URL cannot be changed`,
    },
  ];
};
