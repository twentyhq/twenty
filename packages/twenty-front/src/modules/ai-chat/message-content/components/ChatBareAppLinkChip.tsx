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
        : 'objectNameSingular' in reference &&
          objectMetadataItem.nameSingular === reference.objectNameSingular,
  );

  const getDisplayName = (): string | undefined => {
    switch (reference.kind) {
      case 'records':
      case 'object':
        return referencedObjectMetadataItem?.labelPlural;
      case 'field':
        return referencedObjectMetadataItem?.fields.find(
          (field) => field.name === reference.fieldName,
        )?.label;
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

  if (reference.kind === 'record' && isDefined(referencedObjectMetadataItem)) {
    return (
      <ChatBareRecordLinkChip
        objectMetadataItem={referencedObjectMetadataItem}
        recordId={reference.recordId}
        linkPath={linkPath}
      />
    );
  }

  return (
    <ChatReferenceChip
      reference={{
        ...reference,
        displayName: getDisplayName() ?? fallbackLabel,
        linkPath,
      }}
    />
  );
};
