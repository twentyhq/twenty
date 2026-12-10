import { isArray, isNonEmptyString, isString } from '@sniptt/guards';

import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloInvalidResponseError } from 'src/logic-functions/types/allo-invalid-response-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

type AlloRequest = {
  method: 'GET';
  path: string;
};

type AlloTeam = { id: string; name: string | null };

type AlloApiKeyInfo = {
  scopes: string[];
  team: AlloTeam | null;
};

const ALLO_API_BASE_URL = 'https://api.withallo.com';
// Leaves room inside the 10 second cap Twenty puts on the identify function
const ALLO_API_REQUEST_TIMEOUT_MS = 8_000;

const readJsonOrNull = async ({
  response,
  request: { method, path },
}: {
  response: Response;
  request: AlloRequest;
}): Promise<unknown> => {
  try {
    return await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null;
    }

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

const readTeamOrNull = (team: unknown): AlloTeam | null => {
  if (!isJsonRecord(team) || !isNonEmptyString(team.id)) {
    return null;
  }

  return {
    id: team.id,
    name: isNonEmptyString(team.name) ? team.name : null,
  };
};

export class AlloApiService {
  constructor(private readonly apiKey: string) {}

  async getApiKeyInfoOrThrow(): Promise<AlloApiKeyInfo> {
    const request: AlloRequest = { method: 'GET', path: '/v2/api/me' };
    const data = await this.requestDataOrThrow(request);

    if (!isJsonRecord(data) || !isArray(data.scopes)) {
      throw new AlloInvalidResponseError(request);
    }

    return {
      scopes: data.scopes.filter(isString),
      team: readTeamOrNull(data.team),
    };
  }

  private async requestDataOrThrow(request: AlloRequest): Promise<unknown> {
    const response = await fetch(`${ALLO_API_BASE_URL}${request.path}`, {
      method: request.method,
      headers: {
        Accept: 'application/json',
        Authorization: `Api-Key ${this.apiKey}`,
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

    if (!isJsonRecord(body)) {
      throw new AlloInvalidResponseError(request);
    }

    return body.data;
  }
}
