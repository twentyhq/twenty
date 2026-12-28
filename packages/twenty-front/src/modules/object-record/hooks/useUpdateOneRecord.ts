import { v4 } from 'uuid';
import { triggerUpdateRecordOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRecordOptimisticEffect';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { dispatchObjectRecordOperationBrowserEvent } from '@/browser-event/utils/dispatchObjectRecordOperationBrowserEvent';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { generateUpdateOneRecordMutation } from '@/object-metadata/utils/generateUpdateOneRecordMutation';
import { getObjectTypename } from '@/object-record/cache/utils/getObjectTypename';
import { getRecordFromCache } from '@/object-record/cache/utils/getRecordFromCache';
import { getRecordFromRecordNode } from '@/object-record/cache/utils/getRecordFromRecordNode';
import { getRecordNodeFromRecord } from '@/object-record/cache/utils/getRecordNodeFromRecord';
import { generateRecordCacheFragment } from '@/object-record/cache/utils/generateRecordCacheFragment';
import { updateRecordFromCache } from '@/object-record/cache/utils/updateRecordFromCache';
import { type RecordGqlFields } from 'twenty-shared/types';
import { generateDepthRecordGqlFieldsFromObject } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromObject';
import { generateDepthRecordGqlFieldsFromRecord } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromRecord';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { recordUpdatesBeingSavedCountState } from '@/object-record/states/recordUpdatesBeingSavedCountState';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { computeOptimisticRecordFromInput } from '@/object-record/utils/computeOptimisticRecordFromInput';
import { getUpdatedFieldsFromRecordInput } from '@/object-record/utils/getUpdatedFieldsFromRecordInput';
import { getUpdateOneRecordMutationResponseField } from '@/object-record/utils/getUpdateOneRecordMutationResponseField';
import { sanitizeRecordInput } from '@/object-record/utils/sanitizeRecordInput';
import { trackLatestRecordUpdate } from '@/object-record/utils/trackLatestRecordUpdate';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { isNull } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { buildRecordFromKeysWithSameValue } from '~/utils/array/buildRecordFromKeysWithSameValue';

type UpdateOneRecordArgs<UpdatedObjectRecord> = {
  objectNameSingular: string;
  idToUpdate: string;
  updateOneRecordInput: Partial<Omit<UpdatedObjectRecord, 'id'>>;
  optimisticRecord?: Partial<ObjectRecord>;
  recordGqlFields?: RecordGqlFields;
};

export const useUpdateOneRecord = () => {
  const apolloCoreClient = useApolloCoreClient();
  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const setRecordUpdatesBeingSavedCount = useSetAtomState(
    recordUpdatesBeingSavedCountState,
  );

  const { objectMetadataItems } = useObjectMetadataItems();
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const { refetchAggregateQueries } = useRefetchAggregateQueries();

  const updateOneRecord = async <
    UpdatedObjectRecord extends ObjectRecord = ObjectRecord,
  >({
    objectNameSingular,
    idToUpdate,
    updateOneRecordInput,
    optimisticRecord,
    recordGqlFields,
  }: UpdateOneRecordArgs<UpdatedObjectRecord>) => {
    const objectMetadataItem = objectMetadataItems.find(
      (item) => item.nameSingular === objectNameSingular,
    );

    if (!objectMetadataItem) {
      throw new Error(
        doNotTranslate(
          `Object metadata item not found for ${objectNameSingular}`,
        ),
      );
    }

    const dispatchUpdateOneRecordOperation = (
      updatedRecordFields: Record<string, unknown>,
    ) =>
      dispatchObjectRecordOperationBrowserEvent({
        objectMetadataItem,
        operation: {
          type: 'update-one',
          result: {
            updateInput: {
              recordId: idToUpdate,
              updatedFields:
                getUpdatedFieldsFromRecordInput(updatedRecordFields),
            },
          },
        },
      });

    const optimisticRecordInput =
      optimisticRecord ??
      computeOptimisticRecordFromInput({
        objectMetadataItem,
        currentWorkspaceMember,
        recordInput: updateOneRecordInput,
        cache: apolloCoreClient.cache,
        objectMetadataItems,
        objectPermissionsByObjectMetadataId,
      });

    const computedRecordGqlFields =
      recordGqlFields ??
      generateDepthRecordGqlFieldsFromObject({
        objectMetadataItem,
        objectMetadataItems,
        depth: 1,
      });

    const cachedRecord = getRecordFromCache({
      cache: apolloCoreClient.cache,
      objectMetadataItem,
      objectMetadataItems,
      recordId: idToUpdate,
      recordGqlFields: computedRecordGqlFields,
      objectPermissionsByObjectMetadataId,
    });

    const cachedRecordWithConnection = getRecordNodeFromRecord<ObjectRecord>({
      record: cachedRecord,
      objectMetadataItem,
      objectMetadataItems,
      recordGqlFields: computedRecordGqlFields,
      computeReferences: false,
    });

    const recordUpdate = trackLatestRecordUpdate({
      recordId: idToUpdate,
      recordBeforeUpdate: cachedRecordWithConnection ?? undefined,
    });

    const computedOptimisticRecord = {
      ...cachedRecord,
      ...optimisticRecordInput,
      id: idToUpdate,
      __typename: getObjectTypename(objectMetadataItem.nameSingular),
    };

    const optimisticRecordWithConnection =
      getRecordNodeFromRecord<ObjectRecord>({
        record: computedOptimisticRecord,
        objectMetadataItem,
        objectMetadataItems,
        recordGqlFields: computedRecordGqlFields,
        computeReferences: false,
      });

    const shouldHandleOptimisticCache =
      !isNull(cachedRecord) &&
      isDefined(optimisticRecordWithConnection) &&
      isDefined(cachedRecordWithConnection);

    const optimisticLayerId = v4();
    if (shouldHandleOptimisticCache) {
      const recordGqlFields = generateDepthRecordGqlFieldsFromRecord({
        objectMetadataItem,
        objectMetadataItems,
        record: optimisticRecordInput,
        depth: 1,
      });

      updateRecordFromCache({
        objectMetadataItems,
        objectMetadataItem,
        cache: apolloCoreClient.cache,
        record: computedOptimisticRecord,
        recordGqlFields,
        objectPermissionsByObjectMetadataId,
      });

      triggerUpdateRecordOptimisticEffect({
        optimisticLayerId,
        cache: apolloCoreClient.cache,
        objectMetadataItem,
        currentRecord: cachedRecordWithConnection,
        updatedRecord: optimisticRecordWithConnection,
        recordBeforeUpdate: recordUpdate.lastConfirmedRecord,
        objectMetadataItems,
        objectPermissionsByObjectMetadataId,
        upsertRecordsInStore,
      });
    }

    const mutationResponseField =
      getUpdateOneRecordMutationResponseField(objectNameSingular);

    const sanitizedInput = {
      ...sanitizeRecordInput({
        objectMetadataItem,
        recordInput: updateOneRecordInput,
      }),
    };

    const updateOneRecordMutation = generateUpdateOneRecordMutation({
      objectMetadataItem,
      objectMetadataItems,
      recordGqlFields: computedRecordGqlFields,
      computeReferences: false,
      objectPermissionsByObjectMetadataId,
    });

    setRecordUpdatesBeingSavedCount((count) => count + 1);

    const updatedRecord = await apolloCoreClient
      .mutate({
        mutation: updateOneRecordMutation,
        variables: {
          idToUpdate,
          input: sanitizedInput,
        },
        fetchPolicy: 'no-cache',
        update: (cache, { data }) => {
          const record = (data as Record<string, any>)?.[mutationResponseField];
          if (!isDefined(record) || recordUpdate.isSuperseded()) {
            return;
          }

          cache.writeFragment({
            id: cache.identify(record),
            fragment: generateRecordCacheFragment({
              objectMetadataItems,
              objectMetadataItem,
              recordGqlFields: computedRecordGqlFields,
              objectPermissionsByObjectMetadataId,
            }),
            data: record,
          });
          upsertRecordsInStore({
            partialRecords: [getRecordFromRecordNode({ recordNode: record })],
          });

          triggerUpdateRecordOptimisticEffect({
            cache,
            objectMetadataItem,
            currentRecord: computedOptimisticRecord,
            updatedRecord: record,
            recordBeforeUpdate: recordUpdate.lastConfirmedRecord,
            objectMetadataItems,
            objectPermissionsByObjectMetadataId,
            upsertRecordsInStore,
          });
        },
      })
      .catch((error: Error) => {
        if (!shouldHandleOptimisticCache || recordUpdate.isSuperseded()) {
          throw error;
        }
        const cachedRecordKeys = new Set(Object.keys(cachedRecord));
        const recordKeysAddedByOptimisticCache = Object.keys(
          optimisticRecordInput,
        ).filter((diffKey) => !cachedRecordKeys.has(diffKey));

        const recordGqlFields: RecordGqlFields = {
          ...generateDepthRecordGqlFieldsFromRecord({
            objectMetadataItem,
            objectMetadataItems,
            record: cachedRecord,
            depth: 1,
          }),
          ...buildRecordFromKeysWithSameValue(
            recordKeysAddedByOptimisticCache,
            true,
          ),
        };

        updateRecordFromCache({
          objectMetadataItems,
          objectMetadataItem,
          cache: apolloCoreClient.cache,
          record: {
            ...cachedRecord,
            ...buildRecordFromKeysWithSameValue(
              recordKeysAddedByOptimisticCache,
              null,
            ),
          },
          recordGqlFields,
          objectPermissionsByObjectMetadataId,
        });

        triggerUpdateRecordOptimisticEffect({
          cache: apolloCoreClient.cache,
          objectMetadataItem,
          currentRecord: optimisticRecordWithConnection,
          updatedRecord: cachedRecordWithConnection,
          recordBeforeUpdate: recordUpdate.lastConfirmedRecord,
          objectMetadataItems,
          objectPermissionsByObjectMetadataId,
          upsertRecordsInStore,
        });

        const optimisticallyUpdatedFieldsToRestore = Object.keys(
          optimisticRecordInput,
        ).reduce<Partial<ObjectRecord>>(
          (restoredFields, fieldName) => ({
            ...restoredFields,
            [fieldName]: cachedRecordKeys.has(fieldName)
              ? cachedRecord?.[fieldName]
              : null,
          }),
          {},
        );

        upsertRecordsInStore({
          partialRecords: [
            {
              id: idToUpdate,
              __typename: getObjectTypename(objectMetadataItem.nameSingular),
              ...optimisticallyUpdatedFieldsToRestore,
            },
          ],
        });

        // Views that lay records out by field value, like board columns, only re-sync on update events
        dispatchUpdateOneRecordOperation(
          Object.fromEntries(
            Object.keys(updateOneRecordInput).map((fieldName) => [
              fieldName,
              cachedRecord?.[fieldName] ?? null,
            ]),
          ),
        );

        throw error;
      })
      .finally(() => {
        recordUpdate.settle();
        apolloCoreClient.cache.removeOptimistic(optimisticLayerId);
        setRecordUpdatesBeingSavedCount((count) => count - 1);
      });

    await refetchAggregateQueries({
      objectMetadataNamePlural: objectMetadataItem.namePlural,
    });

    const resultRecord =
      (updatedRecord?.data as Record<string, any>)?.[mutationResponseField] ??
      null;

    if (!recordUpdate.isSuperseded()) {
      dispatchUpdateOneRecordOperation(updateOneRecordInput);
    } else {
      const currentRecord = getRecordFromCache({
        cache: apolloCoreClient.cache,
        objectMetadataItem,
        objectMetadataItems,
        recordId: idToUpdate,
        recordGqlFields: computedRecordGqlFields,
        objectPermissionsByObjectMetadataId,
      });

      dispatchUpdateOneRecordOperation(
        Object.fromEntries(
          Object.keys(updateOneRecordInput).map((fieldName) => [
            fieldName,
            currentRecord?.[fieldName] ?? null,
          ]),
        ),
      );
    }

    return resultRecord;
  };

  return {
    updateOneRecord,
  };
};
