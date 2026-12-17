import { type ApolloCache } from '@apollo/client';
import { isUndefined } from '@sniptt/guards';
import { isBefore } from 'date-fns';
import { type StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { triggerUpdateRelatedQueriesOptimisticEffect } from '@/apollo/optimistic-effect/utils/triggerUpdateRelatedQueriesOptimisticEffect';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRefName } from '@/object-record/cache/utils/getRefName';

type InboxUpdate = {
  id: string;
  updatedAt?: string;
  [key: string]: string | boolean | null | undefined;
};

export const startAiChatThreadInboxCacheUpdate = ({
  cache,
  objectMetadataItems,
  objectNameSingular,
  updates,
}: {
  cache: ApolloCache;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  objectNameSingular:
    | StandardObjectNameSingular.InboxThread
    | StandardObjectNameSingular.InboxThreadParticipant;
  updates: InboxUpdate[];
}) => {
  const optimisticId = v4();
  const originalVersions = new Map<string, string | undefined>();

  const applyUpdates = (records: InboxUpdate[]) => {
    const recordIds: string[] = [];
    for (const record of records) {
      const id = getRefName(objectNameSingular, record.id);

      const changed = cache.modify({
        id,
        fields: (currentValue, { fieldName, readField }) => {
          if (fieldName === '__typename' || isUndefined(record[fieldName])) {
            return currentValue;
          }

          const updatedAt = readField<string>('updatedAt');

          if (!originalVersions.has(id)) {
            originalVersions.set(id, updatedAt);
          }

          const hasNewerVersion = isDefined(record.updatedAt)
            ? isDefined(updatedAt) && isBefore(record.updatedAt, updatedAt)
            : originalVersions.get(id) !== updatedAt;

          return hasNewerVersion ? currentValue : record[fieldName];
        },
      });

      if (changed) {
        recordIds.push(record.id);
      }
    }

    triggerUpdateRelatedQueriesOptimisticEffect({
      cache,
      objectMetadataItems,
      objectNameSingular,
      recordIds,
      includeSource: true,
    });
  };

  cache.batch({
    optimistic: optimisticId,
    update: () => applyUpdates(updates),
  });

  return {
    commit: (writtenRecords: InboxUpdate[] = updates) =>
      cache.batch({
        optimistic: false,
        removeOptimistic: optimisticId,
        update: () => applyUpdates(writtenRecords),
      }),
    rollback: () => cache.removeOptimistic(optimisticId),
  };
};
