import { t } from 'twenty-sdk/front-component';

import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

export const getMessengerHistoryImportErrorReason = (
  error: MessengerHistoryImportState['error'],
): string => {
  switch (error?.code) {
    case 'AUTH_FAILED':
      return t(
        'Messenger signed you out. Reconnect your account in the General tab, then retry.',
      );
    case 'STALLED':
      return t('It stopped responding. Retry to start it again.');
    case 'UNREACHABLE':
      return t('Messenger could not be reached. Retry in a few minutes.');
    default:
      return error?.message ?? t('Retry to continue from the start.');
  }
};
