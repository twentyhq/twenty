import { isDefined } from 'src/utils/is-defined';
import { sleepForMilliseconds } from 'src/utils/sleep-for-milliseconds.util';

import { FIREFLIES_API_MAX_ATTEMPTS } from 'src/logic-functions/constants/fireflies-api-max-attempts.constant';
import { FIREFLIES_API_TIMEOUT_MILLISECONDS } from 'src/logic-functions/constants/fireflies-api-timeout-milliseconds.constant';
import { FIREFLIES_DEFAULT_RETRY_AFTER_MILLISECONDS } from 'src/logic-functions/constants/fireflies-default-retry-after-milliseconds.constant';
import { FIREFLIES_API_RETRY_DELAY_MILLISECONDS } from 'src/logic-functions/constants/fireflies-api-retry-delay-milliseconds.constant';
import { isRetryableFirefliesApiStatus } from 'src/logic-functions/utils/is-retryable-fireflies-api-status.util';

const FIREFLIES_API_URL = 'https://api.fireflies.ai/graphql';

type FirefliesApiSuccess<TData> = {
  ok: true;
  status: number;
  data: TData;
};

type FirefliesApiFailure = {
  ok: false;
  status: number;
  errorMessage: string;
  retryAfterMilliseconds?: number;
};

export type FirefliesApiResult<TData> =
  | FirefliesApiSuccess<TData>
  | FirefliesApiFailure;

const FIREFLIES_API_TIMEOUT_FAILURE: FirefliesApiFailure = {
  ok: false,
  status: 408,
  errorMessage: `Fireflies API did not answer within ${FIREFLIES_API_TIMEOUT_MILLISECONDS / 1_000} seconds`,
};

type FirefliesGraphqlError = {
  message?: string;
  extensions?: {
    code?: string;
  };
};

const HTTP_STATUS_BY_FIREFLIES_ERROR_CODE: Record<string, number> = {
  request_timeout: 408,
  too_many_requests: 429,
  invariant_violation: 500,
};

type FirefliesGraphqlEnvelope<TData> = {
  data?: TData;
  errors?: FirefliesGraphqlError[];
};

type FirefliesApiRequestParams = {
  apiKey: string;
  query: string;
  variables?: Record<string, unknown>;
};

const getRetryAfterMilliseconds = ({
  response,
  status,
}: {
  response: Response;
  status: number;
}): number | undefined => {
  if (status !== 429) {
    return undefined;
  }

  const retryAfterSeconds = Number(response.headers.get('retry-after'));

  return Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
    ? Math.ceil(retryAfterSeconds * 1_000)
    : FIREFLIES_DEFAULT_RETRY_AFTER_MILLISECONDS;
};

export const firefliesApiRequest = async <TData = unknown>(
  params: FirefliesApiRequestParams,
): Promise<FirefliesApiResult<TData>> =>
  performFirefliesApiRequestWithRetries<TData>({
    params,
    signal: AbortSignal.timeout(FIREFLIES_API_TIMEOUT_MILLISECONDS),
    attemptNumber: 1,
  });

const performFirefliesApiRequestWithRetries = async <TData>({
  params,
  signal,
  attemptNumber,
}: {
  params: FirefliesApiRequestParams;
  signal: AbortSignal;
  attemptNumber: number;
}): Promise<FirefliesApiResult<TData>> => {
  const result = await performFirefliesApiRequest<TData>({
    ...params,
    signal,
  });

  if (
    result.ok ||
    signal.aborted ||
    // Requests sent while rate limited count against the next window.
    result.status === 429 ||
    !isRetryableFirefliesApiStatus(result.status) ||
    attemptNumber >= FIREFLIES_API_MAX_ATTEMPTS
  ) {
    return result;
  }

  await sleepForMilliseconds(
    FIREFLIES_API_RETRY_DELAY_MILLISECONDS * attemptNumber,
  );

  return performFirefliesApiRequestWithRetries<TData>({
    params,
    signal,
    attemptNumber: attemptNumber + 1,
  });
};

const performFirefliesApiRequest = async <TData = unknown>({
  apiKey,
  query,
  variables,
  signal,
}: FirefliesApiRequestParams & { signal: AbortSignal }): Promise<
  FirefliesApiResult<TData>
> => {
  let response: Response;

  try {
    response = await fetch(FIREFLIES_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables }),
      signal,
    });
  } catch (error) {
    if (signal.aborted) {
      return FIREFLIES_API_TIMEOUT_FAILURE;
    }

    return {
      ok: false,
      status: 0,
      errorMessage: `Fireflies API request failed: ${(error as Error).message}`,
    };
  }

  let envelope: FirefliesGraphqlEnvelope<TData> | null = null;
  let parseError: Error | null = null;

  try {
    envelope = (await response.json()) as FirefliesGraphqlEnvelope<TData>;
  } catch (error) {
    if (signal.aborted) {
      return FIREFLIES_API_TIMEOUT_FAILURE;
    }

    parseError = error as Error;
  }

  if (
    envelope !== null &&
    isDefined(envelope.errors) &&
    envelope.errors.length > 0
  ) {
    const firefliesGraphqlError = envelope.errors[0];
    const status =
      HTTP_STATUS_BY_FIREFLIES_ERROR_CODE[
        firefliesGraphqlError?.extensions?.code ?? ''
      ] ?? response.status;

    return {
      ok: false,
      status,
      retryAfterMilliseconds: getRetryAfterMilliseconds({ response, status }),
      errorMessage: `Fireflies GraphQL error: ${formatFirefliesGraphqlError(
        firefliesGraphqlError,
      )}`,
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      retryAfterMilliseconds: getRetryAfterMilliseconds({
        response,
        status: response.status,
      }),
      errorMessage: `Fireflies API responded with HTTP ${response.status}`,
    };
  }

  if (parseError !== null) {
    return {
      ok: false,
      status: response.status,
      errorMessage: `Fireflies API returned a non-JSON response: ${parseError.message}`,
    };
  }

  if (envelope === null || !isDefined(envelope.data)) {
    return {
      ok: false,
      status: response.status,
      errorMessage: 'Fireflies GraphQL response was missing a `data` field',
    };
  }

  return { ok: true, status: response.status, data: envelope.data };
};

const formatFirefliesGraphqlError = (
  error: FirefliesGraphqlError | undefined,
): string => {
  const message = error?.message ?? 'Unknown Fireflies GraphQL error';
  const code = error?.extensions?.code;

  return isDefined(code)
    ? `${message} (Fireflies error code ${code})`
    : message;
};
