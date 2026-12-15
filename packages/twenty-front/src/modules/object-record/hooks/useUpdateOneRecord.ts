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
import { updateRecordFromCache } from '@/object-record/cache/utils/updateRecordFromCache';
import { generateRecordCacheFragment } from '@/object-record/cache/utils/generateRecordCacheFragment';
import { type RecordGqlFields } from 'twenty-shared/types';
import { generateDepthRecordGqlFieldsFromObject } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromObject';
import { generateDepthRecordGqlFieldsFromRecord } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromRecord';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { computeOptimisticRecordFromInput } from '@/object-record/utils/computeOptimisticRecordFromInput';
import { getUpdatedFieldsFromRecordInput } from '@/object-record/utils/getUpdatedFieldsFromRecordInput';
import { getUpdateOneRecordMutationResponseField } from '@/object-record/utils/getUpdateOneRecordMutationResponseField';
import { sanitizeRecordInput } from '@/object-record/utils/sanitizeRecordInput';
import { trackLatestRecordUpdate } from '@/object-record/utils/trackLatestRecordUpdate';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isNull } from '@sniptt/guards';
import omit from 'lodash.omit';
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

    const recordUpdate = trackLatestRecordUpdate({
      recordId: idToUpdate,
      fieldNames: [
        ...new Set([
          ...Object.keys(updateOneRecordInput),
          ...Object.keys(optimisticRecordInput),
        ]),
      ],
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
        cache: apolloCoreClient.cache,
        objectMetadataItem,
        currentRecord: cachedRecordWithConnection,
        updatedRecord: optimisticRecordWithConnection,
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

    const updatedRecord = await apolloCoreClient
      .mutate({
        mutation: updateOneRecordMutation,
        variables: {
          idToUpdate,
          input: sanitizedInput,
        },
        // Written by hand so a late reply to an older update never overwrites a newer value.
        fetchPolicy: 'no-cache',
        update: (cache, { data }) => {
          const record = (data as Record<string, any>)?.[mutationResponseField];
          if (!isDefined(record)) {
            return;
          }

          const fieldNamesUpdatedLater =
            recordUpdate.getFieldNamesUpdatedLater();
          const recordNode: RecordGqlNode = {
            ...omit(record, fieldNamesUpdatedLater),
            id: record.id,
            __typename: record.__typename,
          };

          cache.writeFragment({
            id: cache.identify({
              __typename: getObjectTypename(objectMetadataItem.nameSingular),
              id: idToUpdate,
            }),
            fragment: generateRecordCacheFragment({
              objectMetadataItems,
              objectMetadataItem,
              recordGqlFields: omit(
                computedRecordGqlFields,
                fieldNamesUpdatedLater,
              ),
              objectPermissionsByObjectMetadataId,
            }),
            data: recordNode,
          });
          upsertRecordsInStore({
            partialRecords: [getRecordFromRecordNode({ recordNode })],
          });

          if (fieldNamesUpdatedLater.length > 0) {
            return;
          }

          triggerUpdateRecordOptimisticEffect({
            cache,
            objectMetadataItem,
            currentRecord: computedOptimisticRecord,
            updatedRecord: record,
            objectMetadataItems,
            objectPermissionsByObjectMetadataId,
            upsertRecordsInStore,
          });
        },
      })
      .catch((error: Error) => {
        const fieldNamesUpdatedLater = recordUpdate.getFieldNamesUpdatedLater();
        const fieldNamesToRestore = Object.keys(optimisticRecordInput).filter(
          (fieldName) => !fieldNamesUpdatedLater.includes(fieldName),
        );

        if (!shouldHandleOptimisticCache || fieldNamesToRestore.length === 0) {
          throw error;
        }

        const cachedRecordToRestore = omit(
          cachedRecord,
          fieldNamesUpdatedLater,
        ) as ObjectRecord;
        const cachedRecordKeys = new Set(Object.keys(cachedRecordToRestore));
        const recordKeysAddedByOptimisticCache = fieldNamesToRestore.filter(
          (fieldName) => !cachedRecordKeys.has(fieldName),
        );

        const recordGqlFields: RecordGqlFields = {
          ...generateDepthRecordGqlFieldsFromRecord({
            objectMetadataItem,
            objectMetadataItems,
            record: cachedRecordToRestore,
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
            ...cachedRecordToRestore,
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
          objectMetadataItems,
          objectPermissionsByObjectMetadataId,
          upsertRecordsInStore,
        });

        const optimisticallyUpdatedFieldsToRestore = fieldNamesToRestore.reduce<
          Partial<ObjectRecord>
        >(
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
            Object.keys(omit(updateOneRecordInput, fieldNamesUpdatedLater)).map(
              (fieldName) => [fieldName, cachedRecord?.[fieldName] ?? null],
            ),
          ),
        );

        throw error;
      })
      .finally(recordUpdate.settle);

    await refetchAggregateQueries({
      objectMetadataNamePlural: objectMetadataItem.namePlural,
    });

    const resultRecord =
      (updatedRecord?.data as Record<string, any>)?.[mutationResponseField] ??
      null;

    const updatedFieldsNotUpdatedLater = omit(
      updateOneRecordInput,
      recordUpdate.getFieldNamesUpdatedLater(),
    );

    if (Object.keys(updatedFieldsNotUpdatedLater).length > 0) {
      dispatchUpdateOneRecordOperation(updatedFieldsNotUpdatedLater);
    }

    return resultRecord;
  };

  return {
    updateOneRecord,
  };
};
