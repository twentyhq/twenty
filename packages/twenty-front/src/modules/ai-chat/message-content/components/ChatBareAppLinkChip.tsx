import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { ChatBareRecordLinkChip } from '@/ai-chat/message-content/components/ChatBareRecordLinkChip';
import { ChatReferenceChip } from '@/ai-chat/message-content/components/ChatReferenceChip';
import { getChatReferenceDisplayName } from '@/ai-chat/message-content/utils/getChatReferenceDisplayName';
import { isObjectChatReference } from '@/ai-chat/message-content/utils/isObjectChatReference';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useViewById } from '@/views/hooks/useViewById';

type ChatBareAppLinkChipProps = {
  reference: ChatReferenceIdentity;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  fallbackLabel: string;
  linkPath: string;
};

export const ChatBareAppLinkChip = ({
  reference,
  objectMetadataItems,
  fallbackLabel,
  linkPath,
}: ChatBareAppLinkChipProps) => {
  const { view } = useViewById(
    reference.kind === 'view' ? reference.viewId : null,
  );

  const referencedObjectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) =>
      reference.kind === 'records'
        ? objectMetadataItem.id === reference.objectMetadataId
        : isObjectChatReference(reference) &&
          objectMetadataItem.nameSingular === reference.objectNameSingular,
  );

  if (reference.kind === 'record' && isDefined(referencedObjectMetadataItem)) {
    return (
      <ChatBareRecordLinkChip
        objectMetadataItem={referencedObjectMetadataItem}
        recordId={reference.recordId}
        linkPath={linkPath}
      />
    );
  }

  const displayName = getChatReferenceDisplayName({
    reference,
    objectMetadataItem: referencedObjectMetadataItem,
    viewName: view?.name,
  });

  return (
    <ChatReferenceChip
      reference={{
        ...reference,
        displayName: displayName ?? fallbackLabel,
        linkPath,
      }}
    />
  );
};
