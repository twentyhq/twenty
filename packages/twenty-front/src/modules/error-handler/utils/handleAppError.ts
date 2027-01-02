import { checkIfItsAViteStaleChunkLazyLoadingError } from '@/error-handler/utils/checkIfItsAViteStaleChunkLazyLoadingError';
import { isStaleChunkReloadCooldownActive } from '@/error-handler/utils/isStaleChunkReloadCooldownActive';
import {
  captureException,
  flushSentry,
} from '@/error-handler/utils/sentryReporter';
import { storeStaleChunkReloadTimestamp } from '@/error-handler/utils/storeStaleChunkReloadTimestamp';
import { type ErrorInfo } from 'react';
import { type CustomError, isDefined } from 'twenty-shared/utils';
import { reloadWindow } from '~/utils/reloadWindow';

const SENTRY_FLUSH_TIMEOUT_BEFORE_RELOAD_MS = 2_000;

const hasErrorCode = (
  error: Error | CustomError,
): error is CustomError & { code: string } => {
  return 'code' in error && isDefined(error.code);
};

export const handleAppError = ({
  error,
  errorInfo,
}: {
  error: Error | CustomError;
  errorInfo?: ErrorInfo;
}) => {
  captureException(error, (scope) => {
    scope.setExtras({ info: errorInfo });

    const fingerprint = hasErrorCode(error) ? error.code : error.message;
    scope.setFingerprint([fingerprint]);
    error.name = error.message;
    return scope;
  });

  const isViteStaleChunkLazyLoadingError =
    checkIfItsAViteStaleChunkLazyLoadingError(error);

  const shouldAttemptStaleChunkReload =
    isViteStaleChunkLazyLoadingError && !isStaleChunkReloadCooldownActive();

  if (!shouldAttemptStaleChunkReload) {
    return;
  }

  const isReloadTimestampStored = storeStaleChunkReloadTimestamp();

  if (!isReloadTimestampStored) {
    return;
  }

  void flushSentry(SENTRY_FLUSH_TIMEOUT_BEFORE_RELOAD_MS).then(
    reloadWindow,
    reloadWindow,
  );
};
