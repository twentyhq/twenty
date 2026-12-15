import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_API_REQUEST_TIMEOUT_MS } from 'src/logic-functions/constants/google-chat-api-request-timeout-ms';
import { GOOGLE_CHAT_RATE_LIMIT_RETRY_DELAY_MS } from 'src/logic-functions/constants/google-chat-rate-limit-retry-delay-ms';
import { GoogleChatApiError } from 'src/logic-functions/types/google-chat-api-error';
import { callGoogleChatApiOrThrow } from 'src/logic-functions/utils/call-google-chat-api-or-throw';

const RATE_LIMITED_ERROR_CODE = 429;

type GoogleChatApiCall = Omit<
  Parameters<typeof callGoogleChatApiOrThrow>[0],
  'timeoutMs'
> & { deadlineAtMs: number | undefined };

const sleep = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const callOnceOrThrow = async <TResult>({
  deadlineAtMs,
  ...call
}: GoogleChatApiCall): Promise<TResult> => {
  const remainingMs = isDefined(deadlineAtMs)
    ? deadlineAtMs - Date.now()
    : GOOGLE_CHAT_API_REQUEST_TIMEOUT_MS;

  if (remainingMs <= 0) {
    throw new GoogleChatApiError({
      operation: `${call.httpMethod} ${call.path}`,
      description: 'no time left to reach Google Chat',
    });
  }

  return callGoogleChatApiOrThrow<TResult>({
    ...call,
    timeoutMs: Math.min(remainingMs, GOOGLE_CHAT_API_REQUEST_TIMEOUT_MS),
  });
};

export const callGoogleChatApiBeforeDeadlineOrThrow = async <TResult>(
  call: GoogleChatApiCall,
): Promise<TResult> => {
  try {
    return await callOnceOrThrow<TResult>(call);
  } catch (error) {
    const isRateLimited =
      error instanceof GoogleChatApiError &&
      error.errorCode === RATE_LIMITED_ERROR_CODE;
    const hasTimeToRetry =
      !isDefined(call.deadlineAtMs) ||
      Date.now() + GOOGLE_CHAT_RATE_LIMIT_RETRY_DELAY_MS < call.deadlineAtMs;

    if (!isRateLimited || !hasTimeToRetry) {
      throw error;
    }

    await sleep(GOOGLE_CHAT_RATE_LIMIT_RETRY_DELAY_MS);

    return callOnceOrThrow<TResult>(call);
  }
};
