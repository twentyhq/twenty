import { enqueueSnackbar, t } from 'twenty-sdk/front-component';

import { getInstagramHistoryImportErrorReason } from 'src/front-components/utils/get-instagram-history-import-error-reason.util';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';

export const notifyInstagramHistoryImportEnd = ({
  previous,
  next,
}: {
  previous: InstagramHistoryImportState | null;
  next: InstagramHistoryImportState | null;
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
          reason: getInstagramHistoryImportErrorReason(next.error),
        },
      ),
      variant: 'warning',
    });
  }

  if (next.status === 'FAILED') {
    enqueueSnackbar({
      message: t('Instagram import failed. {reason}', {
        reason: getInstagramHistoryImportErrorReason(next.error),
      }),
      variant: 'error',
    });
  }
};
