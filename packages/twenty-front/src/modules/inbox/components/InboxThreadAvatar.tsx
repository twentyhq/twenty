import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { getAvatarGlyph } from '@/object-metadata/utils/getAvatarGlyph';
import { getImageIdentifierFieldMetadataItem } from '@/object-metadata/utils/getImageIdentifierFieldMetadataItem';
import { getImageIdentifierFieldValue } from '@/object-metadata/utils/getImageIdentifierFieldValue';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';

type InboxThreadAvatarProps = {
  thread: AiChatThreadRecord;
  name: string;
};

export const InboxThreadAvatar = ({ thread, name }: InboxThreadAvatarProps) => {
  const { objectMetadataItems } = useObjectMetadataItems();
  const inboxThreadObjectMetadataItem = objectMetadataItems.find(
    ({ nameSingular }) =>
      nameSingular === StandardObjectNameSingular.InboxThread,
  );
  const imageIdentifierFieldMetadataItem = isDefined(
    inboxThreadObjectMetadataItem,
  )
    ? getImageIdentifierFieldMetadataItem(inboxThreadObjectMetadataItem)
    : undefined;

  return (
    <RecordAvatar
      recordChipData={{
        recordId: thread.id,
        name,
        avatarShape: 'circle',
        avatarUrl:
          getImageIdentifierFieldValue(
            thread,
            imageIdentifierFieldMetadataItem,
          ) ?? '',
        avatarGlyph: getAvatarGlyph({
          record: thread,
          imageIdentifierFieldMetadataItem,
        }),
      }}
      size="md"
    />
  );
};
