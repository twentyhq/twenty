import { isArray, isNonEmptyString, isString } from '@sniptt/guards';

import { ALLO_API_BASE_URL } from 'src/constants/allo-api-base-url.constant';
import { ALLO_API_REQUEST_TIMEOUT_MS } from 'src/constants/allo-api-request-timeout-ms.constant';
import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { type AlloApiKeyInfo } from 'src/logic-functions/types/allo-api-key-info.type';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';
import { AlloUnreachableError } from 'src/logic-functions/utils/allo-unreachable-error.util';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

type AlloRequest = {
  method: 'GET';
  path: string;
};

const readJsonOrNull = async ({
  response,
  request: { method, path },
}: {
  response: Response;
  request: Pick<AlloRequest, 'method' | 'path'>;
}): Promise<unknown> => {
  try {
    return await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null;
    }

    // An abort or reset while reading the body is as transient as a failed fetch
    throw new AlloUnreachableError({ method, path, error });
  }
};

const readErrorCode = (errorBody: unknown): string | null => {
  if (!isJsonRecord(errorBody) || !isJsonRecord(errorBody.error)) {
    return null;
  }

  const { code } = errorBody.error;

  return isNonEmptyString(code) ? code : null;
};

const throwInvalidResponse = ({
  method,
  path,
}: Pick<AlloRequest, 'method' | 'path'>): never => {
  throw new Error(`Allo ${method} ${path} returned an unexpected response`);
};

const parseTeam = (data: unknown): AlloApiKeyInfo['team'] => {
  if (!isJsonRecord(data) || !isNonEmptyString(data.id)) {
    return null;
  }

  return {
    id: data.id,
    name: isNonEmptyString(data.name) ? data.name : null,
  };
};

export const createAlloApiClient = ({
  apiKey,
  fetch = globalThis.fetch,
}: {
  apiKey: string;
  fetch?: typeof globalThis.fetch;
}): AlloApiClient => {
  const requestDataOrThrow = async (request: AlloRequest): Promise<unknown> => {
    const response = await fetch(`${ALLO_API_BASE_URL}${request.path}`, {
      method: request.method,
      headers: {
        Accept: 'application/json',
        Authorization: `Api-Key ${apiKey}`,
      },
      signal: AbortSignal.timeout(ALLO_API_REQUEST_TIMEOUT_MS),
    }).catch((error: unknown) => {
      throw new AlloUnreachableError({
        method: request.method,
        path: request.path,
        error,
      });
    });

    if (!response.ok) {
      throw new AlloApiError({
        method: request.method,
        path: request.path,
        status: response.status,
        code: readErrorCode(
          await readJsonOrNull({ response, request }).catch(() => null),
        ),
      });
    }

    const body = await readJsonOrNull({ response, request });

    return isJsonRecord(body) ? body.data : undefined;
  };

  return {
    getApiKeyInfo: async () => {
      const request: AlloRequest = { method: 'GET', path: '/v2/api/me' };
      const data = await requestDataOrThrow(request);

      if (!isJsonRecord(data) || !isArray(data.scopes)) {
        return throwInvalidResponse(request);
      }

      return {
        scopes: data.scopes.filter(isString),
        team: parseTeam(data.team),
      };
    },
  };
};
