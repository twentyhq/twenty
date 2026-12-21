import {
  isArray,
  isBoolean,
  isNonEmptyString,
  isNull,
  isString,
  isUndefined,
} from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloInvalidResponseError } from 'src/logic-functions/types/allo-invalid-response-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { parseAlloConversationCall } from 'src/logic-functions/utils/parse-allo-conversation-call.util';
import {
  isJsonRecord,
  type JsonRecord,
} from 'src/logic-functions/utils/is-json-record.util';

type AlloRequest = {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  body?: JsonRecord;
};

export type AlloWebhook = {
  id: string;
  url: string;
  topics: string[];
  isEnabled: boolean;
  createdAt: string | null;
};

export type AlloPerson = {
  firstName: string | null;
  lastName: string | null;
  jobTitle: string | null;
  phoneNumbers: string[];
  emails: string[];
  // Left out, the contact keeps the company it has in Allo
  alloCompanyId?: string | null;
  customAttributes?: Record<string, string>;
};

export type AlloCompany = { name: string; website: string | null };

type AlloTeam = { id: string; name: string | null };

type AlloApiKeyInfo = {
  scopes: string[];
  team: AlloTeam | null;
};

const ALLO_API_BASE_URL = 'https://api.withallo.com';
const ALLO_WEBHOOKS_PATH = '/v2/api/webhooks';
const ALLO_PEOPLE_PATH = '/v2/api/crm/people';
const ALLO_COMPANIES_PATH = '/v2/api/crm/companies';
const ALLO_PERSON_ATTRIBUTES_PATH = '/v2/api/crm/attributes';
const ALLO_SEARCH_MAX_SIZE = 100;
const RECORDING_UNAVAILABLE_HTTP_STATUSES = [403, 404];
const JSON_CONTENT_TYPE = 'application/json';

const readJsonOrThrow = async ({
  response,
  request,
}: {
  response: Response;
  request: AlloRequest;
}): Promise<unknown> => {
  try {
    return await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new AlloInvalidResponseError(request);
    }

    throw new AlloUnreachableError({ ...request, error });
  }
};

// The status already says what failed, so an unreadable error body only loses its code
const readErrorCodeOrNull = async (
  response: Response,
): Promise<string | null> => {
  try {
    const errorBody: unknown = await response.json();

    if (
      !isJsonRecord(errorBody) ||
      !isJsonRecord(errorBody.error) ||
      !isNonEmptyString(errorBody.error.code)
    ) {
      return null;
    }

    return errorBody.error.code;
  } catch {
    return null;
  }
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

const readWebhookOrThrow = ({
  webhook,
  request,
}: {
  webhook: unknown;
  request: AlloRequest;
}): AlloWebhook => {
  if (
    !isJsonRecord(webhook) ||
    !isNonEmptyString(webhook.id) ||
    !isString(webhook.url) ||
    !isArray(webhook.topics) ||
    !webhook.topics.every(isString) ||
    !isBoolean(webhook.enabled)
  ) {
    throw new AlloInvalidResponseError(request);
  }

  const createdAt = webhook.created_at;

  if (
    !isNull(createdAt) &&
    (!isString(createdAt) || Number.isNaN(Date.parse(createdAt)))
  ) {
    throw new AlloInvalidResponseError(request);
  }

  return {
    id: webhook.id,
    url: webhook.url,
    topics: webhook.topics,
    isEnabled: webhook.enabled,
    createdAt,
  };
};

const getWebhookPath = (webhookId: string): string =>
  `${ALLO_WEBHOOKS_PATH}/${encodeURIComponent(webhookId)}`;

const toAlloPersonBody = (person: AlloPerson): JsonRecord => ({
  name: person.firstName,
  last_name: person.lastName,
  job_title: person.jobTitle,
  numbers: person.phoneNumbers,
  emails: person.emails,
  ...(isUndefined(person.alloCompanyId)
    ? {}
    : { company_id: person.alloCompanyId }),
  ...(isUndefined(person.customAttributes)
    ? {}
    : { custom_attributes: person.customAttributes }),
});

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

  async listWebhooksOrThrow(): Promise<AlloWebhook[]> {
    const request: AlloRequest = { method: 'GET', path: ALLO_WEBHOOKS_PATH };
    const data = await this.requestDataOrThrow(request);

    if (!isArray(data)) {
      throw new AlloInvalidResponseError(request);
    }

    return data.map((webhook) => readWebhookOrThrow({ webhook, request }));
  }

  async getWebhookSigningSecretOrThrow(webhookId: string): Promise<string> {
    const request: AlloRequest = {
      method: 'GET',
      path: getWebhookPath(webhookId),
    };
    const data = await this.requestDataOrThrow(request);

    if (!isJsonRecord(data) || !isNonEmptyString(data.signing_secret)) {
      throw new AlloInvalidResponseError(request);
    }

    return data.signing_secret;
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
      path: ALLO_WEBHOOKS_PATH,
      body: { url, topics },
    };
    const data = await this.requestDataOrThrow(request);

    if (
      !isJsonRecord(data) ||
      !isNonEmptyString(data.id) ||
      !isNonEmptyString(data.signing_secret)
    ) {
      throw new AlloInvalidResponseError(request);
    }

    return { id: data.id, signingSecret: data.signing_secret };
  }

  async createPersonOrThrow({
    person,
    shouldAllowDuplicateNumber,
  }: {
    person: AlloPerson;
    shouldAllowDuplicateNumber: boolean;
  }): Promise<string> {
    const request: AlloRequest = {
      method: 'POST',
      path: ALLO_PEOPLE_PATH,
      body: {
        ...toAlloPersonBody(person),
        allow_duplicate_number: shouldAllowDuplicateNumber,
      },
    };
    const data = await this.requestDataOrThrow(request);

    if (!isJsonRecord(data) || !isNonEmptyString(data.id)) {
      throw new AlloInvalidResponseError(request);
    }

    return data.id;
  }

  async updatePersonOrThrow({
    personId,
    person,
  }: {
    personId: string;
    person: AlloPerson;
  }): Promise<void> {
    await this.requestDataOrThrow({
      method: 'PUT',
      path: `${ALLO_PEOPLE_PATH}/${encodeURIComponent(personId)}`,
      // Twenty decides each person's numbers, even one another Allo person also has
      body: { ...toAlloPersonBody(person), allow_duplicate_number: true },
    });
  }

  async findOrCreateTextPersonAttributeKeyOrThrow(
    label: string,
  ): Promise<string> {
    const request: AlloRequest = {
      method: 'POST',
      path: ALLO_PERSON_ATTRIBUTES_PATH,
      body: { label, type: 'TEXT' },
    };
    const data = await this.requestDataOrThrow(request);

    if (!isJsonRecord(data) || !isNonEmptyString(data.key)) {
      throw new AlloInvalidResponseError(request);
    }

    return data.key;
  }

  async findPersonIdByPhoneNumberOrThrow(
    phoneNumber: string,
  ): Promise<string | null> {
    const request: AlloRequest = {
      method: 'POST',
      path: `${ALLO_PEOPLE_PATH}/search`,
      body: { filters: { phone_number: phoneNumber }, page: 1, size: 1 },
    };
    const data = await this.requestDataOrThrow(request);

    if (!isArray(data)) {
      throw new AlloInvalidResponseError(request);
    }

    if (data.length === 0) {
      return null;
    }

    const [person] = data;

    if (!isJsonRecord(person) || !isNonEmptyString(person.id)) {
      throw new AlloInvalidResponseError(request);
    }

    return person.id;
  }

  async createCompanyOrThrow(company: AlloCompany): Promise<string> {
    const request: AlloRequest = {
      method: 'POST',
      path: ALLO_COMPANIES_PATH,
      body: { name: company.name, website: company.website },
    };
    const data = await this.requestDataOrThrow(request);

    if (!isJsonRecord(data) || !isNonEmptyString(data.id)) {
      throw new AlloInvalidResponseError(request);
    }

    return data.id;
  }

  async updateCompanyOrThrow({
    alloCompanyId,
    company,
  }: {
    alloCompanyId: string;
    company: Pick<AlloCompany, 'name' | 'website'>;
  }): Promise<void> {
    await this.requestDataOrThrow({
      method: 'PUT',
      path: `${ALLO_COMPANIES_PATH}/${encodeURIComponent(alloCompanyId)}`,
      // Allo's PUT keeps omitted fields, so a website only Allo has survives
      body: isNull(company.website)
        ? { name: company.name }
        : { name: company.name, website: company.website },
    });
  }

  async hasCompanyOrThrow(alloCompanyId: string): Promise<boolean> {
    try {
      await this.requestDataOrThrow({
        method: 'GET',
        path: `${ALLO_COMPANIES_PATH}/${encodeURIComponent(alloCompanyId)}`,
      });

      return true;
    } catch (error) {
      if (!isAlloNotFoundError(error)) {
        throw error;
      }

      return false;
    }
  }

  // Allo filters names with "contains", so the exact matches are picked here
  async findCompanyIdsByNameOrThrow(name: string): Promise<string[]> {
    const request: AlloRequest = {
      method: 'POST',
      path: `${ALLO_COMPANIES_PATH}/search`,
      body: {
        filters: { name },
        sort: 'CREATED_ASC',
        page: 1,
        size: ALLO_SEARCH_MAX_SIZE,
      },
    };
    const data = await this.requestDataOrThrow(request);

    if (!isArray(data)) {
      throw new AlloInvalidResponseError(request);
    }

    const comparedName = name.trim().toLowerCase();
    const companyIds: string[] = [];

    for (const company of data) {
      if (
        !isJsonRecord(company) ||
        !isNonEmptyString(company.id) ||
        !isString(company.name)
      ) {
        throw new AlloInvalidResponseError(request);
      }

      if (company.name.trim().toLowerCase() === comparedName) {
        companyIds.push(company.id);
      }
    }

    return companyIds;
  }

  async findRecordingDownloadUrlOrThrow(
    callId: string,
  ): Promise<string | null> {
    const request: AlloRequest = {
      method: 'GET',
      path: `/v2/api/conversations/items/${encodeURIComponent(callId)}/recording`,
    };

    try {
      const data = await this.requestDataOrThrow(request);

      if (!isJsonRecord(data) || !isNonEmptyString(data.url)) {
        throw new AlloInvalidResponseError(request);
      }

      return data.url;
    } catch (error) {
      if (
        error instanceof AlloApiError &&
        RECORDING_UNAVAILABLE_HTTP_STATUSES.includes(error.status)
      ) {
        console.warn(
          `[allo] No recording for call ${callId}: ${error.message}`,
        );

        return null;
      }

      throw error;
    }
  }

  async searchCallsOrThrow({
    from,
    to,
    page,
    size,
  }: {
    from: string;
    to: string;
    page: number;
    size: number;
  }): Promise<{ calls: AlloCallCompletedEvent[]; hasMore: boolean }> {
    const request: AlloRequest = {
      method: 'POST',
      path: '/v2/api/conversations/items/search',
      body: {
        type: 'CALL',
        date: { from, to },
        sort: 'DATE_DESC',
        extend: 'transcript',
        page,
        size,
      },
    };
    const body = await this.requestBodyOrThrow(request);

    if (
      !isJsonRecord(body) ||
      !isArray(body.data) ||
      !isJsonRecord(body.pagination) ||
      !isBoolean(body.pagination.has_more)
    ) {
      throw new AlloInvalidResponseError(request);
    }

    const calls = body.data.map(parseAlloConversationCall).filter(isDefined);
    const unreadableCallCount = body.data.length - calls.length;

    if (unreadableCallCount > 0) {
      console.warn(
        `[allo] Skipped ${unreadableCallCount} unreadable calls on page ${page} of the Allo call search`,
      );
    }

    return { calls, hasMore: body.pagination.has_more };
  }

  async updateWebhookTopicsOrThrow({
    webhookId,
    topics,
  }: {
    webhookId: string;
    topics: string[];
  }): Promise<void> {
    await this.requestDataOrThrow({
      method: 'PUT',
      path: getWebhookPath(webhookId),
      body: { topics },
    });
  }

  async deleteWebhooksOrThrow(webhookIds: string[]): Promise<void> {
    for (const webhookId of webhookIds) {
      await this.deleteWebhookUnlessGoneOrThrow(webhookId);
    }
  }

  private async deleteWebhookUnlessGoneOrThrow(
    webhookId: string,
  ): Promise<void> {
    try {
      await this.requestDataOrThrow({
        method: 'DELETE',
        path: getWebhookPath(webhookId),
      });
    } catch (error) {
      if (!isAlloNotFoundError(error)) {
        throw error;
      }
    }
  }

  private async requestDataOrThrow(request: AlloRequest): Promise<unknown> {
    return (await this.requestBodyOrThrow(request))?.data;
  }

  private async requestBodyOrThrow(
    request: AlloRequest,
  ): Promise<JsonRecord | undefined> {
    const response = await fetch(`${ALLO_API_BASE_URL}${request.path}`, {
      method: request.method,
      headers: {
        Accept: JSON_CONTENT_TYPE,
        Authorization: `Api-Key ${this.apiKey}`,
        'Content-Type': JSON_CONTENT_TYPE,
      },
      body: JSON.stringify(request.body),
      // Shorter than the 10 second timeout of the identify and check functions, so a hung call fails as unreachable
      signal: AbortSignal.timeout(8_000),
    }).catch((error: unknown) => {
      throw new AlloUnreachableError({ ...request, error });
    });

    if (!response.ok) {
      throw new AlloApiError({
        ...request,
        status: response.status,
        code: await readErrorCodeOrNull(response),
      });
    }

    if (response.status === 204) {
      return undefined;
    }

    const body = await readJsonOrThrow({ response, request });

    if (!isJsonRecord(body)) {
      throw new AlloInvalidResponseError(request);
    }

    return body;
  }
}
