import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

export type MessengerHistoryImportPlanning = {
  chatIds?: string[];
  listingStartedAt?: string;
  planJobId?: string;
  resumeAt?: string;
  error?: MessengerHistoryImportState['error'];
};
