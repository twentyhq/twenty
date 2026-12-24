import { isDefined } from 'twenty-sdk/utils';

export const toErrorMessage = (error: unknown): string => {
  if (!(error instanceof Error)) {
    return String(error);
  }

  // fetch only says "fetch failed" and keeps the reason in the cause
  return 'cause' in error && isDefined(error.cause)
    ? `${error.message}; caused by ${toErrorMessage(error.cause)}`
    : error.message;
};
