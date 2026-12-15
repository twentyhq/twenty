export type InstagramLegacyImportHistoryJobPayload = {
  connectedAccountId: string;
  runId: string;
  chunkIndex: number;
  resumeIndex?: number;
};
