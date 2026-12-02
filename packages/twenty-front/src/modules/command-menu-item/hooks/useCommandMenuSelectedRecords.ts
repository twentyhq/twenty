import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { inboxNamesByLegacyNameSelector } from '@/ai-chat/states/selectors/inboxNamesByLegacyNameSelector';
import { shouldUseInboxRecordRoutesSelector } from '@/ai-chat/states/selectors/shouldUseInboxRecordRoutesSelector';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { inboxSelectedChannelViewSelector } from '@/inbox/states/selectors/inboxSelectedChannelViewSelector';
import { inboxThreadStatusByThreadIdFamilySelector } from '@/inbox/states/selectors/inboxThreadStatusByThreadIdFamilySelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { recordPermissionsByRecordIdFamilySelector } from '@/object-record/record-sharing/states/recordPermissionsByRecordIdFamilySelector';
import { recordStoreRecordsSelector } from '@/object-record/record-store/states/selectors/recordStoreRecordsSelector';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isInboxPath } from '~/utils/isInboxPath';

export const useCommandMenuSelectedRecords = ({
  recordIds,
  objectMetadataItem,
}: {
  recordIds: string[];
  objectMetadataItem: EnrichedObjectMetadataItem | undefined;
}) => {
  const location = useLocation();
  const shouldUseInboxRecordRoutes = useAtomStateValue(
    shouldUseInboxRecordRoutesSelector,
  );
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
  const inboxNamesByLegacyName = useAtomStateValue(
    inboxNamesByLegacyNameSelector,
  );
  const inboxStatusThreadIds =
    objectMetadataItem?.nameSingular ===
      inboxNamesByLegacyName.agentChatThread &&
    aiChatThreadParticipants.isLoaded
      ? recordIds
      : [];
  const inboxSelectedChannelView = useAtomStateValue(
    inboxSelectedChannelViewSelector,
  );
  const inboxThreadStatusByThreadId = useAtomFamilySelectorValue(
    inboxThreadStatusByThreadIdFamilySelector,
    {
      threadIds: inboxStatusThreadIds,
      channelId: isInboxPath({
        pathname: location.pathname,
        shouldUseInboxRecordRoutes,
      })
        ? (inboxSelectedChannelView?.channelId ?? null)
        : null,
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
