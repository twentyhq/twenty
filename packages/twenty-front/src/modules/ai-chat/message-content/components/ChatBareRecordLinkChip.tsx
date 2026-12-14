import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { ChatReferenceChip } from '@/ai-chat/message-content/components/ChatReferenceChip';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { getLabelIdentifierFieldValue } from '@/object-metadata/utils/getLabelIdentifierFieldValue';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';

type ChatBareRecordLinkChipProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordId: string;
  linkPath: string;
};

export const ChatBareRecordLinkChip = ({
  objectMetadataItem,
  recordId,
  linkPath,
}: ChatBareRecordLinkChipProps) => {
  const labelIdentifierFieldMetadataItem =
    getLabelIdentifierFieldMetadataItem(objectMetadataItem);

  const { record } = useFindOneRecord({
    objectNameSingular: objectMetadataItem.nameSingular,
    objectRecordId: recordId,
    recordGqlFields: {
      id: true,
      ...(isDefined(labelIdentifierFieldMetadataItem)
        ? { [labelIdentifierFieldMetadataItem.name]: true }
        : {}),
    },
  });

  const recordName = isDefined(record)
    ? getLabelIdentifierFieldValue(
        record,
        labelIdentifierFieldMetadataItem,
      ).trim()
    : undefined;

  return (
    <ChatReferenceChip
      reference={{
        kind: 'record',
        objectNameSingular: objectMetadataItem.nameSingular,
        recordId,
        displayName: isNonEmptyString(recordName)
          ? recordName
          : objectMetadataItem.labelSingular,
        linkPath,
      }}
    />
  );
};
