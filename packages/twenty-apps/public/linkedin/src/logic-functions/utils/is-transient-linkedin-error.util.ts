import { isNumber, isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

const TRANSIENT_HTTP_STATUSES = [429, 500, 502, 503, 504];

// twenty-sdk helpers such as emitEvent only report the status in their message
const SDK_HTTP_STATUS_PATTERN = /\(\) failed: HTTP (\d{3})\b/;

const getHttpStatus = (error: unknown): number | undefined => {
  const status = isObject(error)
    ? (error as { status?: unknown }).status
    : undefined;

  if (isNumber(status)) {
    return status;
  }

  if (!(error instanceof Error)) {
    return undefined;
  }

  const sdkStatus = SDK_HTTP_STATUS_PATTERN.exec(error.message)?.[1];

  return isDefined(sdkStatus) ? Number(sdkStatus) : undefined;
};

export const isTransientLinkedinError = (error: unknown): boolean => {
  const status = getHttpStatus(error);

  return (
    (error instanceof Error &&
      (error.name === 'TypeError' || error.name === 'AbortError')) ||
    (isNumber(status) && TRANSIENT_HTTP_STATUSES.includes(status))
  );
};
