import { isDefined } from 'twenty-shared/utils';
import {
  INBOX_OBJECT_NAMES_BY_LEGACY_NAME,
  LEGACY_INBOX_OBJECT_NAMES_BY_LEGACY_NAME,
} from 'twenty-shared/ai';

import { type ObjectMetadata } from '../../types/ObjectMetadata';
import { findObjectMetadata } from '../records/findObjectMetadata';

// Workspaces are being moved from agentChatThread to inboxThread, so either name may exist
export const findInboxThreadObjectMetadata = (
  objectMetadataItems: ObjectMetadata[],
): ObjectMetadata | undefined =>
  [
    INBOX_OBJECT_NAMES_BY_LEGACY_NAME.agentChatThread,
    LEGACY_INBOX_OBJECT_NAMES_BY_LEGACY_NAME.agentChatThread,
  ]
    .map((objectName) =>
      findObjectMetadata({ objectMetadataItems, objectName }),
    )
    .find(isDefined);
