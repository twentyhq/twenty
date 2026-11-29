import { type Manifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

export const getManifestOAuthClientSecretVariableNames = (
  manifest: Manifest,
): string[] => {
  if (!isDefined(manifest.connectionProviders)) {
    return [];
  }

  return manifest.connectionProviders.flatMap((connectionProvider) =>
    connectionProvider.type === 'oauth'
      ? [connectionProvider.oauth.clientSecretVariable]
      : [],
  );
};
