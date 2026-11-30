import { TwentyApiHttpError } from 'src/logic-functions/utils/twenty-api-http-error.util';

// The generated API client turns an HTTP failure into a plain Error, losing the status retries rely on
export const createDeadlineBoundFetch =
  ({
    deadlineAtMs,
    maxRequestMilliseconds = Number.POSITIVE_INFINITY,
  }: {
    deadlineAtMs: number;
    maxRequestMilliseconds?: number;
  }) =>
  async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const response = await fetch(input, {
      ...init,
      signal: AbortSignal.timeout(
        Math.max(
          Math.min(maxRequestMilliseconds, deadlineAtMs - Date.now()),
          1,
        ),
      ),
    });

    if (!response.ok) {
      throw new TwentyApiHttpError({
        message: `Twenty API answered ${response.status} ${response.statusText}: ${await response.text()}`,
        status: response.status,
      });
    }

    return response;
  };
