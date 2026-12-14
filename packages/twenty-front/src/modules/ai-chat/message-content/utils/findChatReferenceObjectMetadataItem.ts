import { type ChatReferenceIdentity } from 'twenty-shared/ai';

import { isObjectChatReference } from '@/ai-chat/message-content/utils/isObjectChatReference';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';

export const findChatReferenceObjectMetadataItem = ({
  reference,
  objectMetadataItems,
}: {
  reference: ChatReferenceIdentity;
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): EnrichedObjectMetadataItem | undefined => {
  if (reference.kind === 'records') {
    return objectMetadataItems.find(
      (objectMetadataItem) =>
        objectMetadataItem.id === reference.objectMetadataId,
    );
  }

  if (!isObjectChatReference(reference)) {
    return undefined;
  }

  return objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.nameSingular === reference.objectNameSingular,
  );
};
