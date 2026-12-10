import { isArray, isBoolean, isNonEmptyString, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import {
  AlloApiError,
  AlloUnreachableError,
  isAlloNotFoundError,
} from 'src/logic-functions/utils/allo-api-error.util';
import {
  isJsonRecord,
  type JsonRecord,
} from 'src/logic-functions/utils/is-json-record.util';

type AlloRequest = {
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  body?: JsonRecord;
};

type AlloRequestLabel = Pick<AlloRequest, 'method' | 'path'>;

export type AlloWebhook = {
  id: string;
  url: string;
  isEnabled: boolean;
};

type AlloApiKeyInfo = {
  scopes: string[];
  team: { id: string; name: string | null } | null;
};

const ALLO_API_BASE_URL = 'https://api.withallo.com';
// Leaves room inside the 10 second cap Twenty puts on the identify function
const ALLO_API_REQUEST_TIMEOUT_MS = 8_000;

const readJsonOrNull = async ({
  response,
  request: { method, path },
}: {
  response: Response;
  request: AlloRequestLabel;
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

const throwInvalidResponse = ({ method, path }: AlloRequestLabel): never => {
  throw new Error(`Allo ${method} ${path} returned an unexpected response`);
};

const parseWebhook = (data: unknown): AlloWebhook | null => {
  if (
    !isJsonRecord(data) ||
    !isNonEmptyString(data.id) ||
    !isString(data.url)
  ) {
    return null;
  }

  return {
    id: data.id,
    url: data.url,
    isEnabled: isBoolean(data.enabled) && data.enabled,
  };
};

const getWebhookPath = (webhookId: string): string =>
  `/v2/api/webhooks/${encodeURIComponent(webhookId)}`;

const parseTeam = (data: unknown): AlloApiKeyInfo['team'] => {
  if (!isJsonRecord(data) || !isNonEmptyString(data.id)) {
    return null;
  }

  return {
    id: data.id,
    name: isNonEmptyString(data.name) ? data.name : null,
  };
};

export class AlloApiService {
  constructor(private readonly apiKey: string) {}

  async getApiKeyInfoOrThrow(): Promise<AlloApiKeyInfo> {
    const request: AlloRequest = { method: 'GET', path: '/v2/api/me' };
    const data = await this.requestDataOrThrow(request);

    if (!isJsonRecord(data) || !isArray(data.scopes)) {
      return throwInvalidResponse(request);
    }

    return {
      scopes: data.scopes.filter(isString),
      team: parseTeam(data.team),
    };
  }

  async listWebhooksOrThrow(): Promise<AlloWebhook[]> {
    const request: AlloRequest = { method: 'GET', path: '/v2/api/webhooks' };
    const data = await this.requestDataOrThrow(request);

    if (!isArray(data)) {
      return throwInvalidResponse(request);
    }

    return data.map(parseWebhook).filter(isDefined);
  }

  async getWebhookSigningSecretOrThrow(
    webhookId: string,
  ): Promise<string | null> {
    const data = await this.requestDataOrThrow({
      method: 'GET',
      path: getWebhookPath(webhookId),
    });

    return isJsonRecord(data) && isNonEmptyString(data.signing_secret)
      ? data.signing_secret
      : null;
  }

  async createWebhookOrThrow({
    url,
    topics,
  }: {
    url: string;
    topics: string[];
  }): Promise<{ id: string; signingSecret: string }> {
    const request: AlloRequest = {
      method: 'POST',
      path: '/v2/api/webhooks',
      body: { url, topics },
    };
    const data = await this.requestDataOrThrow(request);

    if (!isJsonRecord(data) || !isNonEmptyString(data.id)) {
      return throwInvalidResponse(request);
    }

    const signingSecret = isNonEmptyString(data.signing_secret)
      ? data.signing_secret
      : await this.getWebhookSigningSecretOrThrow(data.id);

    return isDefined(signingSecret)
      ? { id: data.id, signingSecret }
      : throwInvalidResponse(request);
  }

  async deleteWebhooksOrThrow(webhookIds: string[]): Promise<void> {
    for (const webhookId of webhookIds) {
      await this.requestDataOrThrow({
        method: 'DELETE',
        path: getWebhookPath(webhookId),
      }).catch((error: unknown) => {
        if (!isAlloNotFoundError(error)) {
          throw error;
        }
      });
    }
  }

  private async requestDataOrThrow(request: AlloRequest): Promise<unknown> {
    const response = await fetch(`${ALLO_API_BASE_URL}${request.path}`, {
      method: request.method,
      headers: {
        Accept: 'application/json',
        Authorization: `Api-Key ${this.apiKey}`,
        ...(isDefined(request.body)
          ? { 'Content-Type': 'application/json' }
          : {}),
      },
      body: isDefined(request.body) ? JSON.stringify(request.body) : undefined,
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

    if (request.method === 'DELETE') {
      return null;
    }

    const body = await readJsonOrNull({ response, request });

    return isJsonRecord(body) ? body.data : undefined;
  }
}
