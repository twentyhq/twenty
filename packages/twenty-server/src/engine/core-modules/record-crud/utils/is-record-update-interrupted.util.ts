import { TwentyOrmExceptionCode } from 'src/engine/twenty-orm/exceptions/twenty-orm.exception';
import {
  CONNECTION_TERMINATED_MESSAGE,
  QUERY_READ_TIMEOUT_MESSAGE,
} from 'src/engine/workspace-query-executor/constants/postgres-error-messages.constant';

export const isRecordUpdateInterrupted = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false;
  }

  if (error.name === 'AbortError' || error.name === 'TimeoutError') {
    return true;
  }

  if ('code' in error) {
    return (
      error.code === TwentyOrmExceptionCode.QUERY_READ_TIMEOUT ||
      error.code === TwentyOrmExceptionCode.TRANSIENT_DATABASE_ERROR ||
      error.code === 'ABORT_ERR' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ECONNRESET'
    );
  }

  return (
    error.message === QUERY_READ_TIMEOUT_MESSAGE ||
    error.message === CONNECTION_TERMINATED_MESSAGE ||
    error.message === `${CONNECTION_TERMINATED_MESSAGE} unexpectedly` ||
    error.message === 'Request timed out'
  );
};
