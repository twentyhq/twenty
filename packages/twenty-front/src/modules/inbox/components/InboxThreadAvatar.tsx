import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { allowRequestsToTwentyIconsState } from '@/client-config/states/allowRequestsToTwentyIcons';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { getObjectRecordIdentifier } from '@/object-metadata/utils/getObjectRecordIdentifier';
import { RecordAvatar } from '@/object-record/components/RecordAvatar';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type InboxThreadAvatarProps = {
  thread: AiChatThreadRecord;
  name: string;
};

export const InboxThreadAvatar = ({ thread, name }: InboxThreadAvatarProps) => {
  const { objectMetadataItems } = useObjectMetadataItems();
  const allowRequestsToTwentyIcons = useAtomStateValue(
    allowRequestsToTwentyIconsState,
  );
  const inboxThreadObjectMetadataItem = objectMetadataItems.find(
    ({ nameSingular }) =>
      nameSingular === StandardObjectNameSingular.InboxThread,
  );
  const inboxThreadRecordIdentifier = isDefined(inboxThreadObjectMetadataItem)
    ? getObjectRecordIdentifier({
        objectMetadataItem: inboxThreadObjectMetadataItem,
        record: thread,
        allowRequestsToTwentyIcons,
      })
    : undefined;

  return (
    <RecordAvatar
      recordChipData={{
        recordId: thread.id,
        name,
        avatarShape: 'circle',
        avatarUrl: inboxThreadRecordIdentifier?.avatarUrl ?? '',
        avatarGlyph: inboxThreadRecordIdentifier?.avatarGlyph,
      }}
      size="md"
    />
  );
};
