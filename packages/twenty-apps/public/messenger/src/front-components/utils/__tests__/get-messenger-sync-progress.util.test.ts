import { describe, expect, it } from 'vitest';

import { getMessengerSyncProgress } from 'src/front-components/utils/get-messenger-sync-progress.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

const buildHistoryImport = (
  overrides: Partial<MessengerHistoryImportState>,
): MessengerHistoryImportState => ({
  runId: 'run-1',
  importPolicy: 'ALL',
  conversationLimit: 20,
  status: 'IMPORTING',
  importedConversationCount: 0,
  processedConversationCount: 0,
  startedAt: '2026-10-30T00:00:00.000Z',
  ...overrides,
});

describe('getMessengerSyncProgress', () => {
  it('returns the share of processed conversations', () => {
    expect(
      getMessengerSyncProgress(
        buildHistoryImport({
          processedConversationCount: 214,
          totalConversationCount: 510,
        }),
      ),
    ).toBe(41);
  });

  it('never reaches 100% while the run is going', () => {
    expect(
      getMessengerSyncProgress(
        buildHistoryImport({
          processedConversationCount: 510,
          totalConversationCount: 510,
        }),
      ),
    ).toBe(99);
  });

  it('starts at 1% while conversations are still being collected', () => {
    expect(
      getMessengerSyncProgress(
        buildHistoryImport({ processedConversationCount: 40 }),
      ),
    ).toBe(1);
  });

  it('stays at 1% until the first conversations are processed', () => {
    expect(
      getMessengerSyncProgress(
        buildHistoryImport({
          processedConversationCount: 0,
          totalConversationCount: 510,
        }),
      ),
    ).toBe(1);
  });
});
