import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { captureException } from '@/error-handler/utils/sentryReporter';
import { useCallback } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useDebouncedCallback } from 'use-debounce';

import { useListenToObjectRecordOperationBrowserEvent } from '@/browser-event/hooks/useListenToObjectRecordOperationBrowserEvent';
import { type ObjectRecordOperationBrowserEventDetail } from '@/browser-event/types/ObjectRecordOperationBrowserEventDetail';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useRecordIndexTableQuery } from '@/object-record/record-index/hooks/useRecordIndexTableQuery';
import { type ObjectRecordOperation } from '@/object-record/types/ObjectRecordOperation';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

const INBOX_THREAD_LIST_RELOAD_DEBOUNCE_MS = 1000;
const INBOX_THREAD_LIST_RELOAD_MAX_WAIT_MS = 5000;
const INBOX_THREAD_PARTICIPANT_READ_TRACKING_FIELD_NAMES = [
  'lastReadAt',
  'unreadMessageCount',
  'updatedAt',
];

const isReadTrackingOnlyOperation = (operation: ObjectRecordOperation) => {
  if (operation.type !== 'update-one' && operation.type !== 'update-many') {
    return false;
  }

  const updateInputs =
    operation.type === 'update-one'
      ? [operation.result.updateInput]
      : operation.result.updateInputs;

  return updateInputs.every(({ updatedFields }) =>
    updatedFields
      .flatMap((updatedField) => Object.keys(updatedField))
      .every((updatedFieldName) =>
        INBOX_THREAD_PARTICIPANT_READ_TRACKING_FIELD_NAMES.includes(
          updatedFieldName,
        ),
      ),
  );
};

// TODO(@bosiraphael): remove once inbox thread lists use live record lists (https://github.com/twentyhq/core-team-issues/issues/3340)
export const InboxThreadListReloadEffect = () => {
  const {
    objectMetadataItem: inboxThreadObjectMetadataItem,
    objectNameSingular,
  } = useRecordIndexContextOrThrow();
  const { reloadLoadedRecords } = useRecordIndexTableQuery({
    objectNameSingular,
  });
  const inboxThreadParticipantObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    {
      objectName: StandardObjectNameSingular.InboxThreadParticipant,
      objectNameType: 'singular',
    },
  );

  const reloadInboxThreadListDebounced = useDebouncedCallback(
    async () => {
      try {
        await reloadLoadedRecords();
      } catch (error) {
        if (CombinedGraphQLErrors.is(error)) {
          return;
        }

        captureException(
          new Error(doNotTranslate('Failed to reload inbox thread list'), {
            cause: error,
          }),
        );
      }
    },
    INBOX_THREAD_LIST_RELOAD_DEBOUNCE_MS,
    { maxWait: INBOX_THREAD_LIST_RELOAD_MAX_WAIT_MS },
  );

  const handleInboxThreadParticipantOperation = useCallback(
    ({ operation }: ObjectRecordOperationBrowserEventDetail) => {
      if (!isReadTrackingOnlyOperation(operation)) {
        void reloadInboxThreadListDebounced();
      }
    },
    [reloadInboxThreadListDebounced],
  );

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: reloadInboxThreadListDebounced,
    objectMetadataItemId: inboxThreadObjectMetadataItem.id,
  });

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: handleInboxThreadParticipantOperation,
    objectMetadataItemId: inboxThreadParticipantObjectMetadataItem?.id,
    enabled: isDefined(inboxThreadParticipantObjectMetadataItem),
  });

  return null;
};
