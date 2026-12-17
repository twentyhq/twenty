import { type ApolloCache, type StoreObject } from '@apollo/client';
import { isDefined, isEmptyObject, isNonEmptyArray } from 'twenty-shared/utils';

import { readCachedFilterRecord } from '@/apollo/optimistic-effect/utils/readCachedFilterRecord';
import { type CachedObjectRecordQueryVariables } from '@/apollo/types/CachedObjectRecordQueryVariables';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRefName } from '@/object-record/cache/utils/getRefName';
import { isObjectRecordConnectionWithRefs } from '@/object-record/cache/utils/isObjectRecordConnectionWithRefs';
import { getRecordFilterRelationDependencies } from '@/object-record/record-filter/utils/getRecordFilterRelationDependencies';
import { isRecordMatchingFilter } from '@/object-record/record-filter/utils/isRecordMatchingFilter';
import { parseApolloStoreFieldName } from '~/utils/parseApolloStoreFieldName';

export const triggerUpdateRelatedQueriesOptimisticEffect = ({
  cache,
  objectNameSingular,
  recordIds,
  objectMetadataItems,
  optimisticId,
  includeSource = false,
}: {
  cache: ApolloCache;
  objectNameSingular: string;
  recordIds: string[];
  objectMetadataItems: EnrichedObjectMetadataItem[];
  optimisticId?: string;
  includeSource?: boolean;
}) => {
  if (!isNonEmptyArray(recordIds)) {
    return;
  }

  const updatedReferences = new Set(
    recordIds.map((id) => getRefName(objectNameSingular, id)),
  );
  const objectMetadataItemsByIdMap = new Map(
    objectMetadataItems.map((item) => [item.id, item]),
  );

  const update = () =>
    cache.modify<StoreObject>({
      fields: (connection, { fieldName, storeFieldName, readField }) => {
        const { fieldVariables } =
          parseApolloStoreFieldName<CachedObjectRecordQueryVariables>(
            storeFieldName,
          );
        const filter = fieldVariables?.filter;
        if (!isDefined(filter) || isEmptyObject(filter)) {
          return connection;
        }

        const objectMetadataItem = objectMetadataItems.find(
          (item) => item.namePlural === fieldName,
        );
        if (!isDefined(objectMetadataItem)) {
          return connection;
        }

        const isSource =
          includeSource &&
          objectMetadataItem.nameSingular === objectNameSingular;
        if (
          !isSource &&
          !objectMetadataItem.fields.some(
            (field) =>
              field.relation?.targetObjectMetadata.nameSingular ===
              objectNameSingular,
          )
        ) {
          return connection;
        }

        const { subscriptions, filterFields } =
          getRecordFilterRelationDependencies({
            filter,
            objectMetadataItem,
            objectMetadataItemsByIdMap,
          });

        if (
          !isDefined(filterFields) ||
          (!isSource &&
            !subscriptions.some(
              (target) => target.objectNameSingular === objectNameSingular,
            )) ||
          !isObjectRecordConnectionWithRefs(
            objectMetadataItem.nameSingular,
            connection,
          )
        ) {
          return connection;
        }

        const edges = connection.edges.filter(({ node }) => {
          const record = readCachedFilterRecord({
            node,
            fields: filterFields,
            readField,
            updatedReferences,
          });
          return (
            !isDefined(record) ||
            isRecordMatchingFilter({
              record,
              filter,
              objectMetadataItem,
              objectMetadataItems,
            })
          );
        });

        const removed = connection.edges.length - edges.length;
        if (removed === 0) {
          return connection;
        }

        return {
          ...connection,
          edges,
          ...(isDefined(connection.totalCount) && {
            totalCount: Math.max(0, connection.totalCount - removed),
          }),
        };
      },
    });

  if (isDefined(optimisticId)) {
    cache.batch({ optimistic: optimisticId, update });
    return;
  }
  update();
};
