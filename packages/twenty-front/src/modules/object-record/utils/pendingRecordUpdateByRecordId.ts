import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';

export const pendingRecordUpdateByRecordId = new Map<
  string,
  { recordBeforePendingUpdates: RecordGqlNode | undefined }
>();
