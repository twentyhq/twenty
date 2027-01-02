import { triggerUpdateRecordOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRecordOptimisticEffect';
import { apiConfigState } from '@/client-config/states/apiConfigState';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useGetRecordFromCache } from '@/object-record/cache/hooks/useGetRecordFromCache';
import { getRecordNodeFromRecord } from '@/object-record/cache/utils/getRecordNodeFromRecord';
import { updateRecordFromCache } from '@/object-record/cache/utils/updateRecordFromCache';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { useRestoreManyRecordsMutation } from '@/object-record/hooks/useRestoreManyRecordsMutation';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { dispatchObjectRecordOperationBrowserEvent } from '@/browser-event/utils/dispatchObjectRecordOperationBrowserEvent';
import { getRestoreManyRecordsMutationResponseField } from '@/object-record/utils/getRestoreManyRecordsMutationResponseField';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';

type useRestoreManyRecordProps = {
  objectNameSingular: string;
};

type RestoreManyRecordsProps = {
  idsToRestore: string[];
};

export const useRestoreManyRecords = ({
  objectNameSingular,
}: useRestoreManyRecordProps) => {
  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  const apiConfig = useAtomStateValue(apiConfigState);

  const mutationPageSize =
    apiConfig?.mutationMaximumAffectedRecords ?? DEFAULT_MUTATION_BATCH_SIZE;

  const apolloCoreClient = useApolloCoreClient();

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const getRecordFromCache = useGetRecordFromCache({
    objectNameSingular,
  });

  const { restoreManyRecordsMutation } = useRestoreManyRecordsMutation({
    objectNameSingular,
  });

  const { objectMetadataItems } = useObjectMetadataItems();
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const mutationResponseField = getRestoreManyRecordsMutationResponseField(
    objectMetadataItem.namePlural,
  );

  const applyOptimisticEffect = (
    currentRecord: ObjectRecord,
    updatedRecord: ObjectRecord,
  ) => {
    const [currentRecordNode, updatedRecordNode] = [
      currentRecord,
      updatedRecord,
    ].map((record) =>
      getRecordNodeFromRecord<ObjectRecord>({
        record,
        objectMetadataItem,
        objectMetadataItems,
        computeReferences: true,
      }),
    );

    if (!isDefined(currentRecordNode) || !isDefined(updatedRecordNode)) {
      return;
    }

    updateRecordFromCache({
      objectMetadataItems,
      objectMetadataItem,
      cache: apolloCoreClient.cache,
      record: updatedRecord,
      recordGqlFields: { deletedAt: true },
      objectPermissionsByObjectMetadataId,
    });
    triggerUpdateRecordOptimisticEffect({
      cache: apolloCoreClient.cache,
      objectMetadataItem,
      currentRecord: currentRecordNode,
      updatedRecord: updatedRecordNode,
      objectMetadataItems,
      objectPermissionsByObjectMetadataId,
      upsertRecordsInStore,
    });
  };

  const restoreManyRecords = async ({
    idsToRestore,
  }: RestoreManyRecordsProps) => {
    const numberOfBatches = Math.ceil(idsToRestore.length / mutationPageSize);

    const restoredRecords = [];

    for (let batchIndex = 0; batchIndex < numberOfBatches; batchIndex++) {
      const batchedIdsToRestore = idsToRestore.slice(
        batchIndex * mutationPageSize,
        (batchIndex + 1) * mutationPageSize,
      );

      const cachedRecords = batchedIdsToRestore
        .map((idToRestore) =>
          getRecordFromCache(idToRestore, apolloCoreClient.cache),
        )
        .filter(isDefined);

      cachedRecords.forEach((cachedRecord) =>
        applyOptimisticEffect(cachedRecord, {
          ...cachedRecord,
          deletedAt: null,
        }),
      );

      const restoredRecordsResponse = await apolloCoreClient
        .mutate({
          mutation: restoreManyRecordsMutation,
          variables: {
            filter: { id: { in: batchedIdsToRestore } },
          },
        })
        .catch((error: Error) => {
          cachedRecords.forEach((cachedRecord) =>
            applyOptimisticEffect(
              { ...cachedRecord, deletedAt: null },
              cachedRecord,
            ),
          );

          throw error;
        });

      const restoredRecordsForThisBatch =
        (restoredRecordsResponse.data as Record<string, any>)?.[
          mutationResponseField
        ] ?? [];

      restoredRecords.push(...restoredRecordsForThisBatch);

      dispatchObjectRecordOperationBrowserEvent({
        objectMetadataItem,
        operation: {
          type: 'restore-many',
          restoredRecords: restoredRecordsForThisBatch,
        },
      });
    }

    return restoredRecords;
  };

  return { restoreManyRecords };
};
