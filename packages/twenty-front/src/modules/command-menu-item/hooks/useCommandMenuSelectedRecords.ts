import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { useInboxChannelIdOnScreen } from '@/inbox/hooks/useInboxChannelIdOnScreen';
import { inboxThreadStatusByThreadIdFamilySelector } from '@/inbox/states/selectors/inboxThreadStatusByThreadIdFamilySelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { recordPermissionsByRecordIdFamilySelector } from '@/object-record/record-sharing/states/recordPermissionsByRecordIdFamilySelector';
import { recordStoreRecordsSelector } from '@/object-record/record-store/states/selectors/recordStoreRecordsSelector';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useCommandMenuSelectedRecords = ({
  recordIds,
  objectMetadataItem,
}: {
  recordIds: string[];
  objectMetadataItem: EnrichedObjectMetadataItem | undefined;
}) => {
  const storedSelectedRecords = useAtomFamilySelectorValue(
    recordStoreRecordsSelector,
    { recordIds },
  );

  const recordPermissionsByRecordId = useAtomFamilySelectorValue(
    recordPermissionsByRecordIdFamilySelector,
    {
      objectMetadataId: objectMetadataItem?.id ?? '',
      recordIds,
    },
  );

  const aiChatThreadParticipants = useAtomStateValue(
    aiChatThreadParticipantsState,
  );
  const inboxStatusThreadIds =
    objectMetadataItem?.nameSingular ===
      StandardObjectNameSingular.AgentChatThread &&
    aiChatThreadParticipants.isLoaded
      ? recordIds
      : [];
  const { isInboxOnScreen, channelIdOnScreen } = useInboxChannelIdOnScreen();
  const inboxThreadStatusByThreadId = useAtomFamilySelectorValue(
    inboxThreadStatusByThreadIdFamilySelector,
    {
      threadIds: inboxStatusThreadIds,
      channelId: isInboxOnScreen ? channelIdOnScreen : null,
    },
  );

  return storedSelectedRecords.map(
    (record): ObjectRecord => ({
      ...record,
      ...(isDefined(recordPermissionsByRecordId[record.id]) && {
        recordPermissions: recordPermissionsByRecordId[record.id],
      }),
      ...(isDefined(inboxThreadStatusByThreadId[record.id]) && {
        inboxStatus: inboxThreadStatusByThreadId[record.id],
      }),
    }),
  );
};
