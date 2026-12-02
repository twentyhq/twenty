import { useLocation } from 'react-router-dom';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isDefined } from 'twenty-shared/utils';
import { inboxSelectedChannelViewSelector } from '@/inbox/states/selectors/inboxSelectedChannelViewSelector';
import { inboxThreadStatusByThreadIdFamilySelector } from '@/inbox/states/selectors/inboxThreadStatusByThreadIdFamilySelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { recordPermissionsByRecordIdFamilySelector } from '@/object-record/record-sharing/states/recordPermissionsByRecordIdFamilySelector';
import { recordStoreRecordsSelector } from '@/object-record/record-store/states/selectors/recordStoreRecordsSelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isInboxPath } from '~/utils/isInboxPath';

export const useCommandMenuSelectedRecords = ({
  recordIds,
  objectMetadataItem,
}: {
  recordIds: string[];
  objectMetadataItem:
    | Pick<EnrichedObjectMetadataItem, 'id' | 'nameSingular'>
    | undefined;
}) => {
  const location = useLocation();
  const storedSelectedRecords = useAtomFamilySelectorValue(
    recordStoreRecordsSelector,
    { recordIds },
  );

  const recordPermissionsByRecordId = useAtomFamilySelectorValue(
    recordPermissionsByRecordIdFamilySelector,
    {
      objectMetadataId: objectMetadataItem?.id,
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
  const inboxSelectedChannelView = useAtomStateValue(
    inboxSelectedChannelViewSelector,
  );
  const inboxChannelId =
    isInboxPath(location.pathname) && isDefined(inboxSelectedChannelView)
      ? inboxSelectedChannelView.channelId
      : null;
  const inboxThreadStatusByThreadId = useAtomFamilySelectorValue(
    inboxThreadStatusByThreadIdFamilySelector,
    {
      threadIds: inboxStatusThreadIds,
      channelId: inboxChannelId,
    },
  );

  return storedSelectedRecords.map((record): ObjectRecord => ({
    ...record,
    ...(isDefined(recordPermissionsByRecordId[record.id]) && {
      recordPermissions: recordPermissionsByRecordId[record.id],
    }),
    ...(isDefined(inboxThreadStatusByThreadId[record.id]) && {
      inboxStatus: inboxThreadStatusByThreadId[record.id],
    }),
  }));
};
