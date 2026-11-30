import { isNonEmptyString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { TwentyRequestError } from '../errors/TwentyRequestError';
import { i18n } from '../shared/i18n';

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
    response = await fetch(url, init);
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
      message: i18n._('Twenty returned an error ({status}).', {
        status: response.status,
      }),
      status: response.status,
      oauthError: readOAuthError(body),
    });
  }

  return body as TResponse;
};
