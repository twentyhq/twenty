import {
  type ExtendedUIMessagePart,
  mapInboxMessagePartToUIMessagePart,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type InboxMessagePartWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message-part.workspace-entity';

// the model is handed files by id, so a stored part needs no url here
export const mapDBPartToUIMessagePart = (
  part: InboxMessagePartWorkspaceEntity,
): ExtendedUIMessagePart | null =>
  mapInboxMessagePartToUIMessagePart({
    ...part,
    fileMediaType: part.file?.mimeType,
    fileUrl: null,
  });

export const mapDBPartsToUIMessageParts = (
  parts: InboxMessagePartWorkspaceEntity[],
): ExtendedUIMessagePart[] =>
  [...parts]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map(mapDBPartToUIMessagePart)
    .filter(isDefined);
