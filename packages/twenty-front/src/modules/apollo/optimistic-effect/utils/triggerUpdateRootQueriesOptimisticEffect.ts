import { type ApolloCache, type StoreObject } from '@apollo/client';

import { triggerUpdateGroupByQueriesOptimisticEffect } from '@/apollo/optimistic-effect/group-by/utils/triggerUpdateGroupByQueriesOptimisticEffect';
import { sortCachedObjectEdges } from '@/apollo/optimistic-effect/utils/sortCachedObjectEdges';
import { type CachedObjectRecordQueryVariables } from '@/apollo/types/CachedObjectRecordQueryVariables';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordGqlRefEdge } from '@/object-record/cache/types/RecordGqlRefEdge';
import { createCacheEdgeWithRecordRef } from '@/object-record/cache/utils/createCacheEdgeWithRecordRef';
import { isObjectRecordConnectionWithRefs } from '@/object-record/cache/utils/isObjectRecordConnectionWithRefs';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { isRecordMatchingFilter } from '@/object-record/record-filter/utils/isRecordMatchingFilter';
import { isDefined } from 'twenty-shared/utils';
import { parseApolloStoreFieldName } from '~/utils/parseApolloStoreFieldName';

export const triggerUpdateRootQueriesOptimisticEffect = ({
  cache,
  objectMetadataItem,
  objectMetadataItems,
  updatedRecords,
  operation = 'update',
}: {
  cache: ApolloCache;
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  updatedRecords: RecordGqlNode[];
  operation?: 'update' | 'detach';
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

        // Counted from edges, not the filter: one change can reach a list several times (update, then cascaded detach),
        // so only an edge actually added or removed moves the count.
        let rootQueryNextEdges = [
          ...(readField<RecordGqlRefEdge[]>('edges', rootQueryConnection) ??
            []),
        ];
        let totalCountDelta = 0;

        for (const updatedRecord of updatedRecords) {
          const recordEdgeIndex = rootQueryNextEdges.findIndex(
            (edge) => readField('id', edge.node) === updatedRecord.id,
          );
          const isRecordInList = recordEdgeIndex !== -1;
          const shouldBeInList = isRecordMatchingFilter({
            record: updatedRecord,
            filter: rootQueryFilter,
            objectMetadataItem,
            objectMetadataItems,
            shouldAllowUnloadedRelationsToMatch:
              operation === 'update' && isRecordInList,
          });

          if (isRecordInList === shouldBeInList) {
            continue;
          }

          if (isRecordInList) {
            rootQueryNextEdges.splice(recordEdgeIndex, 1);
            totalCountDelta -= 1;
            continue;
          }

          const edge = createCacheEdgeWithRecordRef({
            record: updatedRecord,
            objectMetadataItem,
            toReference,
          });

          if (isDefined(edge)) {
            rootQueryNextEdges.push(edge);
            totalCountDelta += 1;
          }
        }

        if (Array.isArray(rootQueryOrderBy) && rootQueryOrderBy.length > 0) {
          rootQueryNextEdges = sortCachedObjectEdges({
            edges: rootQueryNextEdges,
            orderBy: rootQueryOrderBy,
            readCacheField: readField,
            objectMetadataItem,
            objectMetadataItems,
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
    operation,
    records: updatedRecords,
    shouldMatchRootQueryFilter: true,
  });
};
