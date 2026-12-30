import { captureException } from '@sentry/react';
import { useCallback } from 'react';
import {
  QUERY_DEFAULT_LIMIT_RECORDS,
  QUERY_MAX_RECORDS,
} from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { capitalize, isDefined } from 'twenty-shared/utils';
import { useDebouncedCallback } from 'use-debounce';

import { useListenToObjectRecordOperationBrowserEvent } from '@/browser-event/hooks/useListenToObjectRecordOperationBrowserEvent';
import { type ObjectRecordOperationBrowserEventDetail } from '@/browser-event/types/ObjectRecordOperationBrowserEventDetail';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { type ObjectRecordOperation } from '@/object-record/types/ObjectRecordOperation';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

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

export const InboxThreadListReloadEffect = () => {
  const apolloCoreClient = useApolloCoreClient();
  const inboxThreadObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    {
      objectName: StandardObjectNameSingular.InboxThread,
      objectNameType: 'singular',
    },
  );
  const inboxThreadParticipantObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    {
      objectName: StandardObjectNameSingular.InboxThreadParticipant,
      objectNameType: 'singular',
    },
  );
  const inboxThreadNamePlural = inboxThreadObjectMetadataItem?.namePlural ?? '';

  const reloadOpenInboxThreadLists = useDebouncedCallback(
    async () => {
      const inboxThreadListQueryName = `FindMany${capitalize(inboxThreadNamePlural)}`;
      const openInboxThreadListQueries = [
        ...apolloCoreClient.getObservableQueries('active'),
      ].filter(
        ({ queryName, variables }) =>
          queryName === inboxThreadListQueryName &&
          variables?.limit === QUERY_DEFAULT_LIMIT_RECORDS,
      );

      try {
        await Promise.all(
          openInboxThreadListQueries.map((openInboxThreadListQuery) => {
            const variablesBeforeReload = openInboxThreadListQuery.variables;
            const loadedInboxThreadCount =
              openInboxThreadListQuery.getCurrentResult().data?.[
                inboxThreadNamePlural
              ]?.edges?.length ?? 0;

            return openInboxThreadListQuery.fetchMore({
              variables: {
                limit: Math.min(
                  Math.max(loadedInboxThreadCount, QUERY_DEFAULT_LIMIT_RECORDS),
                  QUERY_MAX_RECORDS,
                ),
              },
              updateQuery: (previousResult, { fetchMoreResult }) =>
                isDeeplyEqual(
                  openInboxThreadListQuery.variables,
                  variablesBeforeReload,
                )
                  ? fetchMoreResult
                  : previousResult,
            });
          }),
        );
      } catch (error) {
        captureException(
          new Error(doNotTranslate('Failed to reload inbox thread lists'), {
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
        void reloadOpenInboxThreadLists();
      }
    },
    [reloadOpenInboxThreadLists],
  );

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: reloadOpenInboxThreadLists,
    objectMetadataItemId: inboxThreadObjectMetadataItem?.id,
    enabled: isDefined(inboxThreadObjectMetadataItem),
  });

  useListenToObjectRecordOperationBrowserEvent({
    onObjectRecordOperationBrowserEvent: handleInboxThreadParticipantOperation,
    objectMetadataItemId: inboxThreadParticipantObjectMetadataItem?.id,
    enabled: isDefined(inboxThreadParticipantObjectMetadataItem),
  });

  return null;
};
