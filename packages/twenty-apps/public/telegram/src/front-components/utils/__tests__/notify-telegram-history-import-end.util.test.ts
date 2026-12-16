import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

const mocks = vi.hoisted(() => ({ enqueueSnackbar: vi.fn() }));

vi.mock('twenty-sdk/front-component', () => ({
  enqueueSnackbar: mocks.enqueueSnackbar,
  t: (message: string, values: Record<string, unknown> = {}) =>
    message.replace(/\{(\w+)\}/g, (_, key) => String(values[key])),
}));

const { notifyTelegramHistoryImportEnd } =
  await import('src/front-components/utils/notify-telegram-history-import-end.util');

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

describe('notifyTelegramHistoryImportEnd', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('announces the number of conversations a finished run imported', () => {
    notifyTelegramHistoryImportEnd({
      previous: buildHistoryImport({}),
      next: buildHistoryImport({
        status: 'COMPLETED',
        importedConversationCount: 1180,
      }),
    });

    expect(mocks.enqueueSnackbar).toHaveBeenCalledExactlyOnceWith({
      message: '1180 past conversations imported',
      variant: 'success',
    });
  });

  it('explains why a run failed', () => {
    notifyTelegramHistoryImportEnd({
      previous: buildHistoryImport({}),
      next: buildHistoryImport({
        status: 'FAILED',
        error: { code: 'UNREACHABLE', message: 'fetch failed' },
      }),
    });

    expect(mocks.enqueueSnackbar).toHaveBeenCalledExactlyOnceWith({
      message:
        'Telegram import failed. Telegram could not be reached. Retry in a few minutes.',
      variant: 'error',
    });
  });

  it('warns when some conversations of a finished run could not be imported', () => {
    notifyTelegramHistoryImportEnd({
      previous: buildHistoryImport({}),
      next: buildHistoryImport({
        status: 'PARTIALLY_FAILED',
        importedConversationCount: 40,
        failedConversationCount: 2,
        error: {
          code: 'STALLED',
          message: 'The import stopped making progress.',
        },
      }),
    });

    expect(mocks.enqueueSnackbar).toHaveBeenCalledExactlyOnceWith({
      message:
        '40 past conversations imported, 2 could not be. It stopped responding. Retry to start it again.',
      variant: 'warning',
    });
  });

  it('stays quiet for a run it never saw going', () => {
    notifyTelegramHistoryImportEnd({
      previous: null,
      next: buildHistoryImport({ status: 'COMPLETED' }),
    });
    notifyTelegramHistoryImportEnd({
      previous: buildHistoryImport({ runId: 'run-0' }),
      next: buildHistoryImport({ status: 'COMPLETED' }),
    });

    expect(mocks.enqueueSnackbar).not.toHaveBeenCalled();
  });
});
