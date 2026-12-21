import { INBOX_THREAD_AVATAR_FIELD_NAMES } from '@/object-record/constants/InboxThreadAvatarFieldNames';
import { StandardObjectNameSingular } from 'twenty-shared/types';

type ObjectMetadataItemWithFieldNames = {
  nameSingular: string;
  fields: { id: string; name: string }[];
};

// TODO(@bosiraphael): temporary override, remove once we settle on an architecture to display avatars as record identifiers for inbox threads
export const getInboxThreadAvatarFieldMetadataIds = (
  objectMetadataItem: ObjectMetadataItemWithFieldNames,
) => {
  if (
    objectMetadataItem.nameSingular !== StandardObjectNameSingular.InboxThread
  ) {
    return [];
  }

  return objectMetadataItem.fields
    .filter((fieldMetadataItem) =>
      INBOX_THREAD_AVATAR_FIELD_NAMES.has(fieldMetadataItem.name),
    )
    .map((fieldMetadataItem) => fieldMetadataItem.id);
};
