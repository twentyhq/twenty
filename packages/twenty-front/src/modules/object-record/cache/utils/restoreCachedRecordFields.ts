import { type ApolloCache } from '@apollo/client';

import { triggerUpdateRecordOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRecordOptimisticEffect';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getObjectTypename } from '@/object-record/cache/utils/getObjectTypename';
import { updateRecordFromCache } from '@/object-record/cache/utils/updateRecordFromCache';
import { generateDepthRecordGqlFieldsFromRecord } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromRecord';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import {
  type ObjectRecordsPermissions,
  type RecordGqlFields,
} from 'twenty-shared/types';
import { buildRecordFromKeysWithSameValue } from '~/utils/array/buildRecordFromKeysWithSameValue';

export const restoreCachedRecordFields = ({
  cache,
  objectMetadataItem,
  objectMetadataItems,
  objectPermissionsByObjectMetadataId,
  cachedRecord,
  fieldNamesToRestore,
  fieldNamesToKeep,
  optimisticRecordWithConnection,
  cachedRecordWithConnection,
  upsertRecordsInStore,
}: {
  cache: ApolloCache;
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  objectPermissionsByObjectMetadataId: Record<string, ObjectRecordsPermissions>;
  cachedRecord: ObjectRecord;
  fieldNamesToRestore: string[];
  fieldNamesToKeep: string[];
  optimisticRecordWithConnection: RecordGqlNode;
  cachedRecordWithConnection: RecordGqlNode;
  upsertRecordsInStore: (props: { partialRecords: ObjectRecord[] }) => void;
}) => {
  const cachedRecordToRestore: ObjectRecord = {
    ...Object.fromEntries(
      Object.entries(cachedRecord).filter(
        ([fieldName]) => !fieldNamesToKeep.includes(fieldName),
      ),
    ),
    id: cachedRecord.id,
    __typename: cachedRecord.__typename,
  };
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
    ...buildRecordFromKeysWithSameValue(recordKeysAddedByOptimisticCache, true),
  };

  updateRecordFromCache({
    objectMetadataItems,
    objectMetadataItem,
    cache,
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
    cache,
    objectMetadataItem,
    currentRecord: optimisticRecordWithConnection,
    updatedRecord: cachedRecordWithConnection,
    objectMetadataItems,
    objectPermissionsByObjectMetadataId,
    upsertRecordsInStore,
  });

  upsertRecordsInStore({
    partialRecords: [
      {
        id: cachedRecord.id,
        __typename: getObjectTypename(objectMetadataItem.nameSingular),
        ...Object.fromEntries(
          fieldNamesToRestore.map((fieldName) => [
            fieldName,
            cachedRecordKeys.has(fieldName) ? cachedRecord[fieldName] : null,
          ]),
        ),
      },
    ],
  });
};
