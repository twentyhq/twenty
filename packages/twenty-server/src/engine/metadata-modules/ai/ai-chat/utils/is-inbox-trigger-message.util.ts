import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { type InboxMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message-part.workspace-entity';

export const isInboxTriggerMessage = ({
  parts,
}: {
  parts?: Pick<InboxMessagePartWorkspaceEntity, 'providerMetadata'>[] | null;
}): boolean =>
  (parts ?? []).some(({ providerMetadata }) => {
    const twentyMetadata = providerMetadata?.twenty;

    return (
      isPlainObject(twentyMetadata) && isDefined(twentyMetadata.agentTrigger)
    );
  });
