import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { pendingRecordUpdateByRecordId } from '@/object-record/utils/pendingRecordUpdateByRecordId';

export const trackLatestRecordUpdate = ({
  recordId,
  recordBeforeUpdate,
}: {
  recordId: string;
  recordBeforeUpdate: RecordGqlNode | undefined;
}) => {
  const update = {
    recordBeforePendingUpdates:
      pendingRecordUpdateByRecordId.get(recordId)?.recordBeforePendingUpdates ??
      recordBeforeUpdate,
  };

  pendingRecordUpdateByRecordId.set(recordId, update);

  let wasSupersededWhenSettled: boolean | undefined;

  const isSuperseded = () =>
    wasSupersededWhenSettled ??
    pendingRecordUpdateByRecordId.get(recordId) !== update;

  return {
    recordBeforePendingUpdates: update.recordBeforePendingUpdates,
    isSuperseded,
    settle: () => {
      wasSupersededWhenSettled = isSuperseded();

      if (!wasSupersededWhenSettled) {
        pendingRecordUpdateByRecordId.delete(recordId);
      }
    },
  };
};
