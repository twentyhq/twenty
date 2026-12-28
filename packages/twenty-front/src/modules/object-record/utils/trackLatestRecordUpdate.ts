import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';
import { latestPendingUpdateByRecordId } from '@/object-record/utils/latestPendingUpdateByRecordId';

export const trackLatestRecordUpdate = ({
  recordId,
  recordBeforeUpdate,
}: {
  recordId: string;
  recordBeforeUpdate: RecordGqlNode | undefined;
}) => {
  const update = {
    lastConfirmedRecord:
      latestPendingUpdateByRecordId.get(recordId)?.lastConfirmedRecord ??
      recordBeforeUpdate,
  };

  latestPendingUpdateByRecordId.set(recordId, update);

  let wasSupersededWhenSettled: boolean | undefined;

  const isSuperseded = () =>
    wasSupersededWhenSettled ??
    latestPendingUpdateByRecordId.get(recordId) !== update;

  return {
    lastConfirmedRecord: update.lastConfirmedRecord,
    isSuperseded,
    settle: () => {
      wasSupersededWhenSettled = isSuperseded();

      if (!wasSupersededWhenSettled) {
        latestPendingUpdateByRecordId.delete(recordId);
      }
    },
  };
};
