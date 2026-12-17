import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_API_BASE_URL } from 'src/logic-functions/constants/google-chat-api-base-url';
import { GOOGLE_CHAT_API_REQUEST_TIMEOUT_MS } from 'src/logic-functions/constants/google-chat-api-request-timeout-ms';
import { GoogleChatApiError } from 'src/logic-functions/types/google-chat-api-error';

type GoogleChatApiErrorBody = {
  error?: { code?: number; message?: string };
};

export const callGoogleChatApiOrThrow = async <TResult>({
  accessToken,
  httpMethod,
  path,
  query,
  body,
  timeoutMs = GOOGLE_CHAT_API_REQUEST_TIMEOUT_MS,
}: {
  accessToken: string;
  httpMethod: 'POST' | 'PATCH' | 'DELETE';
  path: string;
  query?: Record<string, string>;
  body?: Record<string, unknown>;
  timeoutMs?: number;
}): Promise<TResult> => {
  const operation = `${httpMethod} ${path}`;
  const url = new URL(`${GOOGLE_CHAT_API_BASE_URL}/${path}`);

  url.search = new URLSearchParams(query).toString();

  const response = await fetch(url, {
    method: httpMethod,
    headers: {
      authorization: `Bearer ${accessToken}`,
      'content-type': 'application/json',
    },
    body: isDefined(body) ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeoutMs),
  }).catch(() => {
    throw new GoogleChatApiError({
      operation,
      description: 'the request did not reach Google Chat',
    });
  });

  const responseBody: (TResult & GoogleChatApiErrorBody) | undefined =
    await response.json().catch(() => undefined);

  if (!response.ok || !isDefined(responseBody)) {
    throw new GoogleChatApiError({
      operation,
      errorCode: responseBody?.error?.code ?? response.status,
      description: isNonEmptyString(responseBody?.error?.message)
        ? responseBody.error.message
        : `HTTP ${response.status}`,
    });
  }

  return responseBody;
};
