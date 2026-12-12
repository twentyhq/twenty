import { type Manifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

export const getManifestOAuthClientSecretVariableNames = (
  manifest: Pick<Manifest, 'connectionProviders'>,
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
