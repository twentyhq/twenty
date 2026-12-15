import { type ApolloCache, type StoreObject } from '@apollo/client';

import { triggerUpdateGroupByQueriesOptimisticEffect } from '@/apollo/optimistic-effect/group-by/utils/triggerUpdateGroupByQueriesOptimisticEffect';
import { sortCachedObjectEdges } from '@/apollo/optimistic-effect/utils/sortCachedObjectEdges';
import { type CachedObjectRecordQueryVariables } from '@/apollo/types/CachedObjectRecordQueryVariables';
import { encodeCursor } from '@/apollo/utils/encodeCursor';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import { isObjectRecordConnectionWithRefs } from '@/object-record/cache/utils/isObjectRecordConnectionWithRefs';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { isRecordMatchingFilter } from '@/object-record/record-filter/utils/isRecordMatchingFilter';
import { getEdgeTypename, isDefined } from 'twenty-shared/utils';
import { parseApolloStoreFieldName } from '~/utils/parseApolloStoreFieldName';

export const triggerUpdateRootQueriesOptimisticEffect = ({
  cache,
  objectMetadataItem,
  objectMetadataItems,
  updatedRecords,
  shouldKeepRecordsWhenRelationMatchIsUnknown = true,
}: {
  cache: ApolloCache;
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  updatedRecords: RecordGqlNode[];
  shouldKeepRecordsWhenRelationMatchIsUnknown?: boolean;
}) => {
  cache.modify<StoreObject>({
    fields: {
      [objectMetadataItem.namePlural]: (
        rootQueryCachedResponse,
        { readField, storeFieldName, toReference },
      ) => {
        if (
          !isObjectRecordConnectionWithRefs(
            objectMetadataItem.nameSingular,
            rootQueryCachedResponse,
          )
        ) {
          return rootQueryCachedResponse;
        }

        const rootQueryConnection = rootQueryCachedResponse;

        const { fieldVariables: rootQueryVariables } =
          parseApolloStoreFieldName<CachedObjectRecordQueryVariables>(
            storeFieldName,
          );

        const rootQueryFilter = rootQueryVariables?.filter ?? {};
        const rootQueryOrderBy = rootQueryVariables?.orderBy;

        const doesRecordMatchRootQueryFilter = ({
          record,
          shouldAllowUnloadedRelationsToMatch,
        }: {
          record: RecordGqlNode;
          shouldAllowUnloadedRelationsToMatch: boolean;
        }) =>
          isRecordMatchingFilter({
            record,
            filter: rootQueryFilter,
            objectMetadataItem,
            objectMetadataItems,
            shouldAllowUnloadedRelationsToMatch,
          });

        // Counted from edges, not the filter: one change can reach a list several times (update, then cascaded detach),
        // so only an edge actually added or removed moves the count.
        let rootQueryNextEdges = [
          ...(readField<RecordGqlRefEdge[]>('edges', rootQueryConnection) ??
            []),
        ];
        let totalCountDelta = 0;

        for (const updatedRecord of updatedRecords) {
          const updatedRecordIndexInRootQueryEdges =
            rootQueryNextEdges.findIndex(
              (cachedEdge) =>
                readField('id', cachedEdge.node) === updatedRecord.id,
            );
          const updatedRecordFoundInRootQueryEdges =
            updatedRecordIndexInRootQueryEdges > -1;
          const recordMatchesFilter = doesRecordMatchRootQueryFilter({
            record: updatedRecord,
            shouldAllowUnloadedRelationsToMatch: false,
          });
          const recordCouldStillMatchFilter =
            recordMatchesFilter ||
            (shouldKeepRecordsWhenRelationMatchIsUnknown &&
              doesRecordMatchRootQueryFilter({
                record: updatedRecord,
                shouldAllowUnloadedRelationsToMatch: true,
              }));

          if (recordMatchesFilter && !updatedRecordFoundInRootQueryEdges) {
            const updatedRecordNodeReference = toReference(updatedRecord);

            if (isDefined(updatedRecordNodeReference)) {
              rootQueryNextEdges.push({
                __typename: getEdgeTypename(objectMetadataItem.nameSingular),
                node: updatedRecordNodeReference,
                cursor: encodeCursor(updatedRecord),
              });
              totalCountDelta += 1;
            }
          }

          if (
            !recordCouldStillMatchFilter &&
            updatedRecordFoundInRootQueryEdges
          ) {
            rootQueryNextEdges.splice(updatedRecordIndexInRootQueryEdges, 1);
            totalCountDelta -= 1;
          }
        }

        if (Array.isArray(rootQueryOrderBy) && rootQueryOrderBy.length > 0) {
          rootQueryNextEdges = sortCachedObjectEdges({
            edges: rootQueryNextEdges,
            orderBy: rootQueryOrderBy,
            readCacheField: readField,
          });
        }

        const totalCount = readField<number | undefined>(
          'totalCount',
          rootQueryConnection,
        );

        return {
          ...rootQueryConnection,
          edges: rootQueryNextEdges,
          ...(isDefined(totalCount) && {
            totalCount: Math.max(totalCount + totalCountDelta, 0),
          }),
        };
      },
    },
  });

  triggerUpdateGroupByQueriesOptimisticEffect({
    cache,
    objectMetadataItem,
    objectMetadataItems,
    operation: 'update',
    records: updatedRecords,
    shouldMatchRootQueryFilter: true,
    shouldKeepRecordsWhenRelationMatchIsUnknown,
  });
};
