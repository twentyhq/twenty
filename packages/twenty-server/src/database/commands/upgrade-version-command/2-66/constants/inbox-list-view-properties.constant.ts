import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewType } from 'twenty-shared/types';

import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';

export const INBOX_LIST_VIEW_PROPERTIES = {
  type: ViewType.LIST,
  isCompact: false,
  listPinnedFieldMetadataUniversalIdentifier:
    STANDARD_OBJECTS.agentChatThread.fields.lastActivityAt.universalIdentifier,
} as const satisfies Pick<
  UniversalFlatView,
  'type' | 'isCompact' | 'listPinnedFieldMetadataUniversalIdentifier'
>;
