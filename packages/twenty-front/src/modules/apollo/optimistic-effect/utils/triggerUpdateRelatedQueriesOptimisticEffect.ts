import {
  type ApolloCache,
  type Reference,
  type StoreObject,
} from '@apollo/client';
import { isDefined, isEmptyObject, isNonEmptyArray } from 'twenty-shared/utils';

import { readCachedFilterRecord } from '@/apollo/optimistic-effect/utils/readCachedFilterRecord';
import { type CachedObjectRecordQueryVariables } from '@/apollo/types/CachedObjectRecordQueryVariables';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRefName } from '@/object-record/cache/utils/getRefName';
import { isObjectRecordConnectionWithRefs } from '@/object-record/cache/utils/isObjectRecordConnectionWithRefs';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { getRecordFilterRelationDependencies } from '@/object-record/record-filter/utils/getRecordFilterRelationDependencies';
import { isRecordMatchingFilter } from '@/object-record/record-filter/utils/isRecordMatchingFilter';
import { pendingRecordUpdateByRecordId } from '@/object-record/utils/pendingRecordUpdateByRecordId';
import { parseApolloStoreFieldName } from '~/utils/parseApolloStoreFieldName';

export const triggerUpdateRelatedQueriesOptimisticEffect = ({
  cache,
  objectNameSingular,
  recordsBeforeUpdate,
  objectMetadataItems,
  optimisticId,
}: {
  cache: ApolloCache;
  objectNameSingular: string;
  recordsBeforeUpdate: RecordGqlNode[];
  objectMetadataItems: EnrichedObjectMetadataItem[];
  optimisticId?: string;
}) => {
  if (!isNonEmptyArray(recordsBeforeUpdate)) {
    return;
  }

  const updatedReferences = new Set(
    recordsBeforeUpdate.map(({ id }) => getRefName(objectNameSingular, id)),
  );
  const pendingRecordUpdates = isDefined(optimisticId)
    ? []
    : [...pendingRecordUpdateByRecordId.values()];
  const otherConfirmedRecords = pendingRecordUpdates
    .map(({ recordBeforePendingUpdates }) => recordBeforePendingUpdates)
    .filter(isDefined)
    .map((record): [string, RecordGqlNode] => [
      `${record.__typename}:${record.id}`,
      record,
    ])
    .filter(([reference]) => !updatedReferences.has(reference));
  const overridesAfterUpdate = new Map(otherConfirmedRecords);
  const overridesBeforeUpdate = new Map([
    ...otherConfirmedRecords,
    ...recordsBeforeUpdate.map((record): [string, RecordGqlNode] => [
      getRefName(objectNameSingular, record.id),
      record,
    ]),
  ]);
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
        if (
          !objectMetadataItem?.fields.some(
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
          !subscriptions.some(
            (target) => target.objectNameSingular === objectNameSingular,
          ) ||
          !isObjectRecordConnectionWithRefs(
            objectMetadataItem.nameSingular,
            connection,
          )
        ) {
          return connection;
        }

        const isMatchingFilter = ({
          node,
          recordOverridesByReference,
        }: {
          node: Reference;
          recordOverridesByReference: ReadonlyMap<string, RecordGqlNode>;
        }) => {
          const record = readCachedFilterRecord({
            node,
            fields: filterFields,
            readField,
            updatedReferences,
            recordOverridesByReference,
          });

          return isDefined(record)
            ? isRecordMatchingFilter({
                record,
                filter,
                objectMetadataItem,
                objectMetadataItems,
              })
            : undefined;
        };

        const edges = connection.edges.filter(
          ({ node }) =>
            isMatchingFilter({
              node,
              recordOverridesByReference: overridesBeforeUpdate,
            }) !== true ||
            isMatchingFilter({
              node,
              recordOverridesByReference: overridesAfterUpdate,
            }) !== false,
        );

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
