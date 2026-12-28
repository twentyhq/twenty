import {
  type ApolloCache,
  type Reference,
  type StoreObject,
} from '@apollo/client';
import { isDefined, isEmptyObject, isNonEmptyArray } from 'twenty-shared/utils';

import { readAffectedRecordWithFilterFieldsFromCache } from '@/apollo/optimistic-effect/utils/readAffectedRecordWithFilterFieldsFromCache';
import { type CachedObjectRecordQueryVariables } from '@/apollo/types/CachedObjectRecordQueryVariables';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRefName } from '@/object-record/cache/utils/getRefName';
import { isObjectRecordConnectionWithRefs } from '@/object-record/cache/utils/isObjectRecordConnectionWithRefs';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { getRecordFilterRelationDependencies } from '@/object-record/record-filter/utils/getRecordFilterRelationDependencies';
import { isRecordMatchingFilter } from '@/object-record/record-filter/utils/isRecordMatchingFilter';
import { latestPendingUpdateByRecordId } from '@/object-record/utils/latestPendingUpdateByRecordId';
import { parseApolloStoreFieldName } from '~/utils/parseApolloStoreFieldName';

export const triggerUpdateRelationFilteredQueriesOptimisticEffect = ({
  cache,
  updatedObjectNameSingular,
  recordsBeforeUpdate,
  objectMetadataItems,
  optimisticLayerId,
}: {
  cache: ApolloCache;
  updatedObjectNameSingular: string;
  recordsBeforeUpdate: RecordGqlNode[];
  objectMetadataItems: EnrichedObjectMetadataItem[];
  optimisticLayerId?: string;
}) => {
  if (!isNonEmptyArray(recordsBeforeUpdate)) {
    return;
  }

  const updatedRecordReferences = new Set(
    recordsBeforeUpdate.map(({ id }) =>
      getRefName(updatedObjectNameSingular, id),
    ),
  );
  const pendingUpdatesToIgnore = isDefined(optimisticLayerId)
    ? []
    : [...latestPendingUpdateByRecordId.values()];
  const lastConfirmedVersionsOfOtherPendingRecords = pendingUpdatesToIgnore
    .map(({ lastConfirmedRecord }) => lastConfirmedRecord)
    .filter(isDefined)
    .map((record): [string, RecordGqlNode] => [
      `${record.__typename}:${record.id}`,
      record,
    ])
    .filter(([reference]) => !updatedRecordReferences.has(reference));
  const recordsOverridingCacheAfterUpdate = new Map(
    lastConfirmedVersionsOfOtherPendingRecords,
  );
  const recordsOverridingCacheBeforeUpdate = new Map([
    ...lastConfirmedVersionsOfOtherPendingRecords,
    ...recordsBeforeUpdate.map((record): [string, RecordGqlNode] => [
      getRefName(updatedObjectNameSingular, record.id),
      record,
    ]),
  ]);
  const objectMetadataItemsByIdMap = new Map(
    objectMetadataItems.map((item) => [item.id, item]),
  );

  const removeRowsThatStoppedMatching = () =>
    cache.modify<StoreObject>({
      fields: (cachedQueryResult, { fieldName, storeFieldName, readField }) => {
        const { fieldVariables: queryVariables } =
          parseApolloStoreFieldName<CachedObjectRecordQueryVariables>(
            storeFieldName,
          );
        const queryFilter = queryVariables?.filter;
        if (!isDefined(queryFilter) || isEmptyObject(queryFilter)) {
          return cachedQueryResult;
        }

        const listedObjectMetadataItem = objectMetadataItems.find(
          (item) => item.namePlural === fieldName,
        );
        if (
          !listedObjectMetadataItem?.fields.some(
            (field) =>
              field.relation?.targetObjectMetadata.nameSingular ===
              updatedObjectNameSingular,
          )
        ) {
          return cachedQueryResult;
        }

        const { subscriptions, gqlFieldsNeededByFilter } =
          getRecordFilterRelationDependencies({
            filter: queryFilter,
            objectMetadataItem: listedObjectMetadataItem,
            objectMetadataItemsByIdMap,
          });

        if (
          !isDefined(gqlFieldsNeededByFilter) ||
          !subscriptions.some(
            ({ objectNameSingular }) =>
              objectNameSingular === updatedObjectNameSingular,
          ) ||
          !isObjectRecordConnectionWithRefs(
            listedObjectMetadataItem.nameSingular,
            cachedQueryResult,
          )
        ) {
          return cachedQueryResult;
        }

        const isRowMatchingFilterOrUndefinedIfUnknown = ({
          rowReference,
          recordsOverridingCacheByReference,
        }: {
          rowReference: Reference;
          recordsOverridingCacheByReference: ReadonlyMap<string, RecordGqlNode>;
        }) => {
          const recordWithFilterFields =
            readAffectedRecordWithFilterFieldsFromCache({
              recordReference: rowReference,
              gqlFieldsNeededByFilter,
              readField,
              updatedRecordReferences,
              recordsOverridingCacheByReference,
            });

          return isDefined(recordWithFilterFields)
            ? isRecordMatchingFilter({
                record: recordWithFilterFields,
                filter: queryFilter,
                objectMetadataItem: listedObjectMetadataItem,
                objectMetadataItems,
              })
            : undefined;
        };

        const remainingEdges = cachedQueryResult.edges.filter(
          ({ node: rowReference }) => {
            const wasMatchingBeforeUpdate =
              isRowMatchingFilterOrUndefinedIfUnknown({
                rowReference,
                recordsOverridingCacheByReference:
                  recordsOverridingCacheBeforeUpdate,
              });

            if (wasMatchingBeforeUpdate !== true) {
              return true;
            }

            const isMatchingAfterUpdate =
              isRowMatchingFilterOrUndefinedIfUnknown({
                rowReference,
                recordsOverridingCacheByReference:
                  recordsOverridingCacheAfterUpdate,
              });

            return isMatchingAfterUpdate !== false;
          },
        );

        const removedRowCount =
          cachedQueryResult.edges.length - remainingEdges.length;
        if (removedRowCount === 0) {
          return cachedQueryResult;
        }

        return {
          ...cachedQueryResult,
          edges: remainingEdges,
          ...(isDefined(cachedQueryResult.totalCount) && {
            totalCount: Math.max(
              0,
              cachedQueryResult.totalCount - removedRowCount,
            ),
          }),
        };
      },
    });

  if (isDefined(optimisticLayerId)) {
    cache.batch({
      optimistic: optimisticLayerId,
      update: removeRowsThatStoppedMatching,
    });
    return;
  }

  removeRowsThatStoppedMatching();
};
