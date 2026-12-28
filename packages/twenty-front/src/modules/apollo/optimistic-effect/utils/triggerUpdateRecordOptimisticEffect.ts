import { type ApolloCache } from '@apollo/client';

import { triggerUpdateRecordOptimisticEffectByBatch } from '@/apollo/optimistic-effect/utils/triggerUpdateRecordOptimisticEffectByBatch';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type ObjectRecordsPermissions } from 'twenty-shared/types';

export const triggerUpdateRecordOptimisticEffect = ({
  currentRecord,
  updatedRecord,
  recordBeforeUpdate = currentRecord,
  ...options
}: {
  optimisticLayerId?: string;
  cache: ApolloCache;
  objectMetadataItem: EnrichedObjectMetadataItem;
  currentRecord: RecordGqlNode;
  recordBeforeUpdate?: RecordGqlNode;
  updatedRecord: RecordGqlNode;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  objectPermissionsByObjectMetadataId: Record<string, ObjectRecordsPermissions>;
  upsertRecordsInStore: (props: { partialRecords: ObjectRecord[] }) => void;
}) =>
  triggerUpdateRecordOptimisticEffectByBatch({
    ...options,
    currentRecords: [currentRecord],
    updatedRecords: [updatedRecord],
    recordsBeforeUpdate: [recordBeforeUpdate],
  });
