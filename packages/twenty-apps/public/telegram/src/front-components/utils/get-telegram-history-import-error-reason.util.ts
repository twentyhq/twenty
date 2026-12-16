import { t } from 'twenty-sdk/front-component';

import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

export const getTelegramHistoryImportErrorReason = (
  error: TelegramHistoryImportState['error'],
): string => {
  switch (error?.code) {
    case 'AUTH_FAILED':
      return t(
        'This Telegram session has ended. Reconnect your account in the General tab, then retry.',
      );
    case 'STALLED':
      return t('It stopped responding. Retry to start it again.');
    case 'UNREACHABLE':
      return t('Telegram could not be reached. Retry in a few minutes.');
    default:
      return error?.message ?? t('Retry to continue from the start.');
  }
};
