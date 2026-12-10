import { RECORD_LIST_INBOX_THREAD_AVATAR_FIELD_NAMES } from '@/object-record/record-list/constants/RecordListInboxThreadAvatarFieldNames';
import { StandardObjectNameSingular } from 'twenty-shared/types';

type ObjectMetadataItemWithFieldNames = {
  nameSingular: string;
  fields: { id: string; name: string }[];
};

// TODO(@bosiraphael): temporary override, remove once we settle on an architecture to display avatars as record identifiers for inbox threads
export const getRecordListInboxThreadAvatarFieldMetadataIds = (
  objectMetadataItem: ObjectMetadataItemWithFieldNames,
) => {
  if (
    objectMetadataItem.nameSingular !==
    StandardObjectNameSingular.AgentChatThread
  ) {
    return [];
  }

  return objectMetadataItem.fields
    .filter((fieldMetadataItem) =>
      RECORD_LIST_INBOX_THREAD_AVATAR_FIELD_NAMES.has(fieldMetadataItem.name),
    )
    .map((fieldMetadataItem) => fieldMetadataItem.id);
};
