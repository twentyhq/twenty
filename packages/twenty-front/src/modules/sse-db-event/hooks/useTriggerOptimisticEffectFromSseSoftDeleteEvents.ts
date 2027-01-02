import { triggerUpdateRecordOptimisticEffectByBatch } from '@/apollo/optimistic-effect/utils/triggerUpdateRecordOptimisticEffectByBatch';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { objectMetadataItemsWithFieldsSelector } from '@/object-metadata/states/objectMetadataItemsWithFieldsSelector';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getObjectTypename } from '@/object-record/cache/utils/getObjectTypename';
import { updateRecordFromCache } from '@/object-record/cache/utils/updateRecordFromCache';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { useRefetchAggregateQueriesForObjectMetadataItem } from '@/object-record/hooks/useRefetchAggregateQueriesForObjectMetadataItem';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { useDebouncedCallback } from 'use-debounce';
import {
  type DatabaseEventAction,
  type ObjectRecordEvent,
} from '~/generated-metadata/graphql';

export const useTriggerOptimisticEffectFromSseSoftDeleteEvents = (
  action: DatabaseEventAction.DELETED | DatabaseEventAction.RESTORED,
) => {
  const store = useStore();
  const apolloCoreClient = useApolloCoreClient();
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const { refetchAggregateQueriesForObjectMetadataItem } =
    useRefetchAggregateQueriesForObjectMetadataItem();
  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  const debouncedRefetchAggregateQueriesForObjectMetadataItem =
    useDebouncedCallback(refetchAggregateQueriesForObjectMetadataItem, 100);

  const triggerOptimisticEffectFromSseSoftDeleteEvents = useCallback(
    ({
      objectRecordEvents,
      objectMetadataItem,
    }: {
      objectRecordEvents: ObjectRecordEvent[];
      objectMetadataItem: EnrichedObjectMetadataItem;
    }) => {
      const objectMetadataItems = store.get(
        objectMetadataItemsWithFieldsSelector.atom,
      );

      const matchingEvents = objectRecordEvents.filter(
        (objectRecordEvent) => objectRecordEvent.action === action,
      );

      if (matchingEvents.length === 0) {
        return;
      }

      const cache = apolloCoreClient.cache;
      const __typename = getObjectTypename(objectMetadataItem.nameSingular);

      const currentRecords = matchingEvents.map(
        ({ properties }) =>
          ({ ...properties.before, __typename }) as RecordGqlNode,
      );
      const updatedRecords = matchingEvents.map(
        ({ properties }) =>
          ({ ...properties.after, __typename }) as RecordGqlNode,
      );

      for (const record of updatedRecords) {
        updateRecordFromCache({
          objectMetadataItems,
          objectMetadataItem,
          cache,
          record,
          recordGqlFields: { deletedAt: true },
          objectPermissionsByObjectMetadataId,
        });
      }

      triggerUpdateRecordOptimisticEffectByBatch({
        cache,
        objectMetadataItem,
        objectMetadataItems,
        currentRecords,
        updatedRecords,
        upsertRecordsInStore,
        objectPermissionsByObjectMetadataId,
      });

      debouncedRefetchAggregateQueriesForObjectMetadataItem({
        objectMetadataItem,
      });
    },
    [
      action,
      apolloCoreClient,
      store,
      objectPermissionsByObjectMetadataId,
      debouncedRefetchAggregateQueriesForObjectMetadataItem,
      upsertRecordsInStore,
    ],
  );

  return { triggerOptimisticEffectFromSseSoftDeleteEvents };
};
