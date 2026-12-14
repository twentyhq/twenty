import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { v4 } from 'uuid';

import { INBOX_THREAD_VIEW_SORT_DEFINITION } from 'src/engine/workspace-manager/twenty-standard-application/constants/inbox-thread-view-sort-definition.constant';
import { type UniversalFlatViewSort } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-sort.type';

export const buildInboxThreadViewSortToCreate = ({
  viewUniversalIdentifier,
  applicationUniversalIdentifier,
  createdAt,
}: {
  viewUniversalIdentifier: string;
  applicationUniversalIdentifier: string;
  createdAt: string;
}): UniversalFlatViewSort & { id: string } => ({
  id: v4(),
  universalIdentifier: v4(),
  applicationUniversalIdentifier,
  viewUniversalIdentifier,
  fieldMetadataUniversalIdentifier:
    STANDARD_OBJECTS.agentChatThread.fields[
      INBOX_THREAD_VIEW_SORT_DEFINITION.fieldName
    ].universalIdentifier,
  direction: INBOX_THREAD_VIEW_SORT_DEFINITION.direction,
  subFieldName: null,
  relationTargetFieldMetadataUniversalIdentifier: null,
  createdAt,
  updatedAt: createdAt,
  deletedAt: null,
});
