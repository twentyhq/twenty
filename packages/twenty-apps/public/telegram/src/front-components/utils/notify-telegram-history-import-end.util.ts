import { enqueueSnackbar, t } from 'twenty-sdk/front-component';

import { getTelegramHistoryImportErrorReason } from 'src/front-components/utils/get-telegram-history-import-error-reason.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

export const notifyTelegramHistoryImportEnd = ({
  previous,
  next,
}: {
  previous: TelegramHistoryImportState | null;
  next: TelegramHistoryImportState | null;
}): void => {
  if (previous?.status !== 'IMPORTING' || previous.runId !== next?.runId) {
    return;
  }

  if (next.status === 'COMPLETED') {
    enqueueSnackbar({
      message: t('{count} past conversations imported', {
        count: next.importedConversationCount,
      }),
      variant: 'success',
    });
  }

  if (next.status === 'FAILED') {
    enqueueSnackbar({
      message: t('Telegram import failed. {reason}', {
        reason: getTelegramHistoryImportErrorReason(next.error),
      }),
      variant: 'error',
    });
  }
};
