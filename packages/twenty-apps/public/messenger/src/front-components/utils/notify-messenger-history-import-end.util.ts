import { enqueueSnackbar, t } from 'twenty-sdk/front-component';

import { getMessengerHistoryImportErrorReason } from 'src/front-components/utils/get-messenger-history-import-error-reason.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

export const notifyMessengerHistoryImportEnd = ({
  previous,
  next,
}: {
  previous: MessengerHistoryImportState | null;
  next: MessengerHistoryImportState | null;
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

  if (next.status === 'PARTIALLY_FAILED') {
    enqueueSnackbar({
      message: t(
        '{count} past conversations imported, {failedCount} could not be. {reason}',
        {
          count: next.importedConversationCount,
          failedCount: next.failedConversationCount ?? 0,
          reason: getMessengerHistoryImportErrorReason(next.error),
        },
      ),
      variant: 'warning',
    });
  }

  if (next.status === 'FAILED') {
    enqueueSnackbar({
      message: t('Messenger import failed. {reason}', {
        reason: getMessengerHistoryImportErrorReason(next.error),
      }),
      variant: 'error',
    });
  }
};
