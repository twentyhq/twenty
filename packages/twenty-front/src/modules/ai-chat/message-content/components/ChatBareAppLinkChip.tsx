import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { ChatBareRecordLinkChip } from '@/ai-chat/message-content/components/ChatBareRecordLinkChip';
import { ChatReferenceChip } from '@/ai-chat/message-content/components/ChatReferenceChip';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useViewById } from '@/views/hooks/useViewById';

type ChatBareAppLinkChipProps = {
  reference: ChatReferenceIdentity;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  fallbackLabel: string;
};

export const ChatBareAppLinkChip = ({
  reference,
  objectMetadataItems,
  fallbackLabel,
}: ChatBareAppLinkChipProps) => {
  const { view } = useViewById(
    reference.kind === 'view' ? reference.viewId : null,
  );

  const findObjectMetadataItem = (
    predicate: (objectMetadataItem: EnrichedObjectMetadataItem) => boolean,
  ) => objectMetadataItems.find(predicate);

  const getDisplayName = (): string | undefined => {
    switch (reference.kind) {
      case 'records':
        return findObjectMetadataItem(
          (objectMetadataItem) =>
            objectMetadataItem.id === reference.objectMetadataId,
        )?.labelPlural;
      case 'object':
        return findObjectMetadataItem(
          (objectMetadataItem) =>
            objectMetadataItem.nameSingular === reference.objectNameSingular,
        )?.labelPlural;
      case 'field':
        return findObjectMetadataItem(
          (objectMetadataItem) =>
            objectMetadataItem.nameSingular === reference.objectNameSingular,
        )?.fields.find((field) => field.name === reference.fieldName)?.label;
      case 'view':
        return view?.name;
      case 'record':
      case 'role':
      case 'app':
      case 'skill':
        return undefined;
      default:
        return assertUnreachable(reference);
    }
  };

  if (reference.kind === 'record') {
    const recordObjectMetadataItem = findObjectMetadataItem(
      (objectMetadataItem) =>
        objectMetadataItem.nameSingular === reference.objectNameSingular,
    );

    if (isDefined(recordObjectMetadataItem)) {
      return (
        <ChatBareRecordLinkChip
          objectMetadataItem={recordObjectMetadataItem}
          recordId={reference.recordId}
        />
      );
    }
  }

  return (
    <ChatReferenceChip
      reference={{
        ...reference,
        displayName: getDisplayName() ?? fallbackLabel,
      }}
    />
  );
};
