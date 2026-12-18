import { describe, expect, it } from 'vitest';

import { getTelegramSyncProgress } from 'src/front-components/utils/get-telegram-sync-progress.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

const buildHistoryImport = (
  overrides: Partial<TelegramHistoryImportState>,
): TelegramHistoryImportState => ({
  runId: 'run-1',
  importPolicy: 'ALL',
  conversationLimit: 20,
  status: 'IMPORTING',
  importedConversationCount: 0,
  processedConversationCount: 0,
  startedAt: '2026-10-30T00:00:00.000Z',
  ...overrides,
});

describe('getTelegramSyncProgress', () => {
  it('returns the share of processed conversations', () => {
    expect(
      getTelegramSyncProgress(
        buildHistoryImport({
          processedConversationCount: 214,
          totalConversationCount: 510,
        }),
      ),
    ).toBe(41);
  });

  it('never reaches 100% while the run is going', () => {
    expect(
      getTelegramSyncProgress(
        buildHistoryImport({
          processedConversationCount: 510,
          totalConversationCount: 510,
        }),
      ),
    ).toBe(99);
  });

  it('starts at 1% while conversations are still being collected', () => {
    expect(
      getTelegramSyncProgress(
        buildHistoryImport({ processedConversationCount: 40 }),
      ),
    ).toBe(1);
  });

  it('stays at 1% until the first conversations are processed', () => {
    expect(
      getTelegramSyncProgress(
        buildHistoryImport({
          processedConversationCount: 0,
          totalConversationCount: 510,
        }),
      ),
    ).toBe(1);
  });
});
