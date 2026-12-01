import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isNonEmptyArray, isPlainObject } from 'twenty-shared/utils';

import { REQUEST_TIMEOUT_MS } from '../constants/REQUEST_TIMEOUT_MS';
import { TwentyRequestError } from '../errors/TwentyRequestError';
import { i18n } from '../shared/i18n';
import { getGraphqlErrorMessage } from './getGraphqlErrorMessage';

// A GraphQL endpoint can answer 4xx with its usual errors array; its message beats a bare status
const readGraphqlErrorMessage = (body: unknown): string | undefined => {
  if (
    !isPlainObject(body) ||
    !Array.isArray(body.errors) ||
    !isNonEmptyArray(body.errors)
  ) {
    return undefined;
  }

  const [firstError] = body.errors;

  return isPlainObject(firstError) && isNonEmptyString(firstError.message)
    ? getGraphqlErrorMessage({
        message: firstError.message,
        extensions: isPlainObject(firstError.extensions)
          ? firstError.extensions
          : undefined,
      })
    : undefined;
};

const readOAuthError = (body: unknown) => {
  if (!isPlainObject(body) || !('error' in body)) {
    return undefined;
  }

  return isNonEmptyString(body.error) ? body.error : undefined;
};

export const requestJson = async <TResponse>(
  url: string,
  init?: RequestInit,
): Promise<TResponse> => {
  let response: Response;

  try {
    // A hung request would otherwise block every caller sharing it, such as the token refresh
    response = await fetch(url, {
      ...init,
      signal: init?.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new TwentyRequestError({
      message: i18n._(
        'Could not reach Twenty. Check the URL and your connection.',
      ),
      status: 0,
    });
  }

  const body: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    throw new TwentyRequestError({
      message:
        readGraphqlErrorMessage(body) ??
        i18n._('Twenty returned an error ({status}).', {
          status: response.status,
        }),
      status: response.status,
      oauthError: readOAuthError(body),
    });
  }

  if (!isDefined(body)) {
    throw new TwentyRequestError({
      message: i18n._('Twenty returned an invalid response.'),
      status: response.status,
    });
  }

  return body as TResponse;
};
