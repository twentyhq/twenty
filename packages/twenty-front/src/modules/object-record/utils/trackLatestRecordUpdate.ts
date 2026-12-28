import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';

type RecordUpdate = {
  recordBeforePendingUpdates: RecordGqlNode | undefined;
};

const latestUpdateByRecordId = new Map<string, RecordUpdate>();

export const trackLatestRecordUpdate = ({
  recordId,
  recordBeforeUpdate,
}: {
  recordId: string;
  recordBeforeUpdate: RecordGqlNode | undefined;
}) => {
  const update: RecordUpdate = {
    recordBeforePendingUpdates:
      latestUpdateByRecordId.get(recordId)?.recordBeforePendingUpdates ??
      recordBeforeUpdate,
  };

  latestUpdateByRecordId.set(recordId, update);

  let wasSupersededWhenSettled: boolean | undefined;

  const isSuperseded = () =>
    wasSupersededWhenSettled ?? latestUpdateByRecordId.get(recordId) !== update;

  return {
    recordBeforePendingUpdates: update.recordBeforePendingUpdates,
    isSuperseded,
    settle: () => {
      wasSupersededWhenSettled = isSuperseded();

      if (!wasSupersededWhenSettled) {
        latestUpdateByRecordId.delete(recordId);
      }
    },
  };
};
