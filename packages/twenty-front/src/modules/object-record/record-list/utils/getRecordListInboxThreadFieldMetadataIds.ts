import { RECORD_LIST_INBOX_THREAD_AVATAR_FIELD_NAMES } from '@/object-record/record-list/constants/RecordListInboxThreadAvatarFieldNames';
import { RECORD_LIST_INBOX_THREAD_CHANNEL_STATUS_FIELD_NAMES } from '@/object-record/record-list/constants/RecordListInboxThreadChannelStatusFieldNames';
import { StandardObjectNameSingular } from 'twenty-shared/types';

type ObjectMetadataItemWithFieldNames = {
  nameSingular: string;
  fields: { id: string; name: string }[];
};

export const getRecordListInboxThreadFieldMetadataIds = (
  objectMetadataItem: ObjectMetadataItemWithFieldNames,
) => {
  if (
    objectMetadataItem.nameSingular !==
    StandardObjectNameSingular.AgentChatThread
  ) {
    return [];
  }

  return objectMetadataItem.fields
    .filter(
      (fieldMetadataItem) =>
        RECORD_LIST_INBOX_THREAD_AVATAR_FIELD_NAMES.has(
          fieldMetadataItem.name,
        ) ||
        RECORD_LIST_INBOX_THREAD_CHANNEL_STATUS_FIELD_NAMES.has(
          fieldMetadataItem.name,
        ),
    )
    .map((fieldMetadataItem) => fieldMetadataItem.id);
};
