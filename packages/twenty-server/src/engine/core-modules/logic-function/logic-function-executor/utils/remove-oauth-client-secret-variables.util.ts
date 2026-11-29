import { isDefined } from 'twenty-shared/utils';

import { type FlatConnectionProviderMaps } from 'src/engine/metadata-modules/flat-connection-provider/types/flat-connection-provider-maps.type';
import { findFlatEntitiesByApplicationId } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entities-by-application-id.util';

// Only Twenty's token exchange uses an OAuth client secret, so app code never receives it.
export const removeOAuthClientSecretVariables = ({
  serverVariables,
  flatConnectionProviderMaps,
  applicationId,
  additionalClientSecretVariableNames = [],
}: {
  serverVariables: Record<string, string>;
  flatConnectionProviderMaps: FlatConnectionProviderMaps;
  applicationId: string;
  additionalClientSecretVariableNames?: string[];
}): Record<string, string> => {
  const clientSecretVariableNames = new Set([
    ...additionalClientSecretVariableNames,
    ...findFlatEntitiesByApplicationId({
      flatEntityMaps: flatConnectionProviderMaps,
      applicationId,
    })
      .map(
        (flatConnectionProvider) =>
          flatConnectionProvider.oauthConfig?.clientSecretVariable,
      )
      .filter(isDefined),
  ]);

  return Object.fromEntries(
    Object.entries(serverVariables).filter(
      ([variableName]) => !clientSecretVariableNames.has(variableName),
    ),
  );
};
