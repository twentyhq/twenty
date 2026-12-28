import { type RecordGqlNode } from '@/object-record/graphql/types/RecordGqlNode';

export const latestPendingUpdateByRecordId = new Map<
  string,
  { lastConfirmedRecord: RecordGqlNode | undefined }
>();
