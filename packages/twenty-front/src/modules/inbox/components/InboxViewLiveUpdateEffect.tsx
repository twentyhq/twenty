import { inboxNamesByLegacyNameSelector } from '@/ai-chat/states/selectors/inboxNamesByLegacyNameSelector';
import { useListenToObjectRecordOperationBrowserEvent } from '@/browser-event/hooks/useListenToObjectRecordOperationBrowserEvent';
import { type ObjectRecordOperationBrowserEventDetail } from '@/browser-event/types/ObjectRecordOperationBrowserEventDetail';
import { INBOX_VIEW_PARTICIPANT_MEMBERSHIP_FIELD_NAMES } from '@/inbox/constants/InboxViewParticipantMembershipFieldNames';
import { INBOX_VIEW_REFETCH_DEBOUNCE_IN_MS } from '@/inbox/constants/InboxViewRefetchDebounceInMs';
import { INBOX_VIEW_THREAD_MEMBERSHIP_FIELD_NAMES } from '@/inbox/constants/InboxViewThreadMembershipFieldNames';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { useRefetchAggregateQueriesForObjectMetadataItem } from '@/object-record/hooks/useRefetchAggregateQueriesForObjectMetadataItem';
import { useRefetchFindManyRecords } from '@/object-record/hooks/useRefetchFindManyRecords';
import { isObjectRecordOperationTouchingFields } from '@/object-record/utils/isObjectRecordOperationTouchingFields';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';
import { useDebouncedCallback } from 'use-debounce';

// Presets read these fields, which the list subscription cannot evaluate
type InboxViewLiveUpdateEffectProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
};

export const InboxViewLiveUpdateEffect = ({
  objectMetadataItem,
}: InboxViewLiveUpdateEffectProps) => {
  const inboxNamesByLegacyName = useAtomStateValue(
    inboxNamesByLegacyNameSelector,
  );
  const participantObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    {
      objectName: inboxNamesByLegacyName.agentChatThreadParticipant,
      objectNameType: 'singular',
    },
  );

  const { refetchFindManyRecords } = useRefetchFindManyRecords({
    objectMetadataNamePlural: objectMetadataItem.namePlural,
  });

  const { refetchAggregateQueriesForObjectMetadataItem } =
    useRefetchAggregateQueriesForObjectMetadataItem();

  const debouncedRefetchInboxViewThreads = useDebouncedCallback(() => {
    void refetchFindManyRecords();
    void refetchAggregateQueriesForObjectMetadataItem({ objectMetadataItem });
  }, INBOX_VIEW_REFETCH_DEBOUNCE_IN_MS);

  const refetchWhenTouching =
    (fieldNames: string[]) =>
    ({ operation }: ObjectRecordOperationBrowserEventDetail) => {
      if (isObjectRecordOperationTouchingFields({ operation, fieldNames })) {
        debouncedRefetchInboxViewThreads();
      }
    };

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: refetchWhenTouching(
      INBOX_VIEW_THREAD_MEMBERSHIP_FIELD_NAMES,
    ),
    objectMetadataItemId: objectMetadataItem.id,
  });

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: refetchWhenTouching(
      INBOX_VIEW_PARTICIPANT_MEMBERSHIP_FIELD_NAMES,
    ),
    objectMetadataItemId: participantObjectMetadataItem?.id,
    enabled: isDefined(participantObjectMetadataItem),
  });

  return null;
};
