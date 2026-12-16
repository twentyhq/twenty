import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';

export type InstagramHistoryImportPlanning = {
  chatIds?: string[];
  listingStartedAt?: string;
  planJobId?: string;
  resumeAt?: string;
  error?: InstagramHistoryImportState['error'];
};
