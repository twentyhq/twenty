import { type ActorMetadata, FieldActorSource } from 'twenty-shared/types';

import { type FlatApiKey } from 'src/engine/core-modules/api-key/types/flat-api-key.type';

type BuildCreatedByFromApiKeyArgs = {
  apiKey: Pick<FlatApiKey, 'id' | 'name'>;
};
export const buildCreatedByFromApiKey = ({
  apiKey,
}: BuildCreatedByFromApiKeyArgs): ActorMetadata => ({
  source: FieldActorSource.API,
  name: apiKey.name,
  workspaceMemberId: null,
  context: { apiKeyId: apiKey.id },
});
