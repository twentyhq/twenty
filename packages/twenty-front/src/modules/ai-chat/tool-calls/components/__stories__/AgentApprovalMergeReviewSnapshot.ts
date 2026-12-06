export type AgentApprovalMergeReviewSnapshot = {
  pairs: {
    pairId: string;
    priorityRecordId: string;
    sourceRecordIds: readonly [string, string];
  }[];
};
