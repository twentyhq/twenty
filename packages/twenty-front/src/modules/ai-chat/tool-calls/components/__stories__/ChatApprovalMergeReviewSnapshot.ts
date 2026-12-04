export type ChatApprovalMergeReviewSnapshot = {
  pairs: {
    pairId: string;
    priorityRecordId: string;
    sourceRecordIds: readonly [string, string];
  }[];
};
