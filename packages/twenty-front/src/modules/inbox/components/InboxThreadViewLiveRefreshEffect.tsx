import {
  INBOX_VIEW_PRESET_PARTICIPANT_FIELD_NAMES,
  INBOX_VIEW_PRESET_THREAD_FIELD_NAMES,
} from 'twenty-shared/ai';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useDebouncedCallback } from 'use-debounce';

import { useListenToObjectRecordOperationBrowserEvent } from '@/browser-event/hooks/useListenToObjectRecordOperationBrowserEvent';
import { type ObjectRecordOperationBrowserEventDetail } from '@/browser-event/types/ObjectRecordOperationBrowserEventDetail';
import { INBOX_THREAD_VIEW_LIVE_REFRESH_DEBOUNCE_IN_MS } from '@/inbox/constants/InboxThreadViewLiveRefreshDebounceInMs';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useRefetchAggregateQueriesForObjectMetadataItem } from '@/object-record/hooks/useRefetchAggregateQueriesForObjectMetadataItem';
import { useRefetchFindManyRecords } from '@/object-record/hooks/useRefetchFindManyRecords';
import { isObjectRecordOperationTouchingFields } from '@/object-record/utils/isObjectRecordOperationTouchingFields';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

type InboxThreadViewLiveRefreshEffectProps = {
  inboxThreadObjectMetadataItem: EnrichedObjectMetadataItem;
};

export const InboxThreadViewLiveRefreshEffect = ({
  inboxThreadObjectMetadataItem,
}: InboxThreadViewLiveRefreshEffectProps) => {
  const inboxThreadParticipantObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    {
      objectName: StandardObjectNameSingular.AgentChatThreadParticipant,
      objectNameType: 'singular',
    },
  );

  const { refetchFindManyRecords } = useRefetchFindManyRecords({
    objectMetadataNamePlural: inboxThreadObjectMetadataItem.namePlural,
  });

  const { refetchAggregateQueriesForObjectMetadataItem } =
    useRefetchAggregateQueriesForObjectMetadataItem();

  const debouncedRefetchInboxThreadViews = useDebouncedCallback(() => {
    void refetchFindManyRecords();
    void refetchAggregateQueriesForObjectMetadataItem({
      objectMetadataItem: inboxThreadObjectMetadataItem,
    });
  }, INBOX_THREAD_VIEW_LIVE_REFRESH_DEBOUNCE_IN_MS);

  const handleInboxThreadOperation = ({
    operation,
  }: Pick<ObjectRecordOperationBrowserEventDetail, 'operation'>) => {
    if (
      isObjectRecordOperationTouchingFields({
        operation,
        fieldNames: INBOX_VIEW_PRESET_THREAD_FIELD_NAMES,
      })
    ) {
      debouncedRefetchInboxThreadViews();
    }
  };

  const handleInboxThreadParticipantOperation = ({
    operation,
  }: Pick<ObjectRecordOperationBrowserEventDetail, 'operation'>) => {
    if (
      isObjectRecordOperationTouchingFields({
        operation,
        fieldNames: INBOX_VIEW_PRESET_PARTICIPANT_FIELD_NAMES,
      })
    ) {
      debouncedRefetchInboxThreadViews();
    }
  };

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: handleInboxThreadOperation,
    objectMetadataItemId: inboxThreadObjectMetadataItem.id,
  });

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: handleInboxThreadParticipantOperation,
    objectMetadataItemId: inboxThreadParticipantObjectMetadataItem?.id,
    enabled: isDefined(inboxThreadParticipantObjectMetadataItem),
  });

  return null;
};
