import { isArray, isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { AircallApiError } from 'src/logic-functions/types/aircall-api-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type AircallInsightCardLine } from 'src/logic-functions/types/aircall-insight-card-line.type';
import { type AircallPastCallsPage } from 'src/logic-functions/types/aircall-past-calls-page.type';
import { type AircallUtterance } from 'src/logic-functions/types/aircall-utterance.type';
import { type AircallWebhook } from 'src/logic-functions/types/aircall-webhook.type';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import { parseAircallCall } from 'src/logic-functions/utils/parse-aircall-call.util';
import { parseAircallUtterance } from 'src/logic-functions/utils/parse-aircall-utterance.util';
import { parseAircallWebhook } from 'src/logic-functions/utils/parse-aircall-webhook.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const AIRCALL_API_BASE_URL = 'https://api.aircall.io';
// Leaves room inside the 10 second cap Twenty puts on the identify function
const AIRCALL_API_REQUEST_TIMEOUT_MILLISECONDS = 8_000;
const AIRCALL_WEBHOOKS_PATH = '/v1/webhooks';
const AIRCALL_WEBHOOK_NAME = 'Twenty';
const CALLS_PER_PAGE = 10;
const NOT_FOUND_STATUS = 404;

type AircallRequest = {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  body?: Record<string, unknown>;
};

export class AircallApiService {
  // The key is the Aircall API ID and API token joined by a colon
  constructor(private readonly apiKey: string) {}

  async getCompanyNameOrThrow(): Promise<string> {
    const path = '/v1/company';
    const body = await this.requestOrThrow({ method: 'GET', path });

    if (
      !isJsonRecord(body) ||
      !isJsonRecord(body.company) ||
      !isNonEmptyString(body.company.name)
    ) {
      throw new AircallApiError({
        request: `GET ${path}`,
        reason: 'returned an unexpected response',
      });
    }

    return body.company.name;
  }

  async listCallsNewestFirstOrThrow({
    fromUnixSeconds,
    toUnixSeconds,
    page,
  }: Pick<
    AircallPastCallsPage,
    'fromUnixSeconds' | 'toUnixSeconds' | 'page'
  >): Promise<{ calls: AircallCall[]; hasNextPage: boolean }> {
    const path = `/v1/calls?from=${fromUnixSeconds}&to=${toUnixSeconds}&order=desc&fetch_contact=true&per_page=${CALLS_PER_PAGE}&page=${page}`;
    const body = await this.requestOrThrow({ method: 'GET', path });

    if (!isJsonRecord(body) || !isArray(body.calls)) {
      throw new AircallApiError({
        request: `GET ${path}`,
        reason: 'returned an unexpected response',
      });
    }

    const calls = body.calls.map(parseAircallCall).filter(isDefined);

    if (calls.length < body.calls.length) {
      console.warn(
        `[aircall] Skipped ${body.calls.length - calls.length} unreadable calls of GET ${path}`,
      );
    }

    return { calls, hasNextPage: this.hasNextPage(body) };
  }

  async findCallAudioUrlOrThrow(callId: string): Promise<string | null> {
    const path = `/v1/calls/${callId}`;
    const body = await this.requestOrThrow({ method: 'GET', path });

    if (!isJsonRecord(body) || !isJsonRecord(body.call)) {
      throw new AircallApiError({
        request: `GET ${path}`,
        reason: 'returned an unexpected response',
      });
    }

    return (
      [body.call.recording, body.call.voicemail].find(isNonEmptyString) ?? null
    );
  }

  async getCallUtterancesOrThrow(callId: string): Promise<AircallUtterance[]> {
    const path = `/v1/calls/${callId}/transcription`;
    const body = await this.requestOrThrow({ method: 'GET', path });

    if (
      !isJsonRecord(body) ||
      !isJsonRecord(body.transcription) ||
      !isJsonRecord(body.transcription.content) ||
      !isArray(body.transcription.content.utterances)
    ) {
      throw new AircallApiError({
        request: `GET ${path}`,
        reason: 'returned an unexpected response',
      });
    }

    const { utterances } = body.transcription.content;
    const readableUtterances = utterances
      .map(parseAircallUtterance)
      .filter(isDefined);

    if (isNonEmptyArray(utterances) && !isNonEmptyArray(readableUtterances)) {
      throw new AircallApiError({
        request: `GET ${path}`,
        reason: 'returned no readable utterance',
      });
    }

    return readableUtterances;
  }

  async getCallSummaryOrThrow(callId: string): Promise<string> {
    const path = `/v1/calls/${callId}/summary`;
    const body = await this.requestOrThrow({ method: 'GET', path });

    if (
      !isJsonRecord(body) ||
      !isJsonRecord(body.summary) ||
      !isNonEmptyString(body.summary.content)
    ) {
      throw new AircallApiError({
        request: `GET ${path}`,
        reason: 'returned an unexpected response',
      });
    }

    return body.summary.content;
  }

  async sendInsightCardOrThrow({
    callId,
    lines,
  }: {
    callId: string;
    lines: AircallInsightCardLine[];
  }): Promise<void> {
    await this.requestOrThrow({
      method: 'POST',
      path: `/v1/calls/${callId}/insight_cards`,
      body: { contents: lines },
    });
  }

  async listWebhooksOldestFirstOrThrow(page = 1): Promise<AircallWebhook[]> {
    const path = `${AIRCALL_WEBHOOKS_PATH}?order=asc&per_page=50&page=${page}`;
    const body = await this.requestOrThrow({ method: 'GET', path });

    if (!isJsonRecord(body) || !isArray(body.webhooks)) {
      throw new AircallApiError({
        request: `GET ${path}`,
        reason: 'returned an unexpected response',
      });
    }

    const webhooks = body.webhooks.map(parseAircallWebhook).filter(isDefined);

    return this.hasNextPage(body)
      ? [...webhooks, ...(await this.listWebhooksOldestFirstOrThrow(page + 1))]
      : webhooks;
  }

  async createWebhookOrThrow({
    url,
    events,
  }: Pick<AircallWebhook, 'url' | 'events'>): Promise<void> {
    await this.requestOrThrow({
      method: 'POST',
      path: AIRCALL_WEBHOOKS_PATH,
      body: { custom_name: AIRCALL_WEBHOOK_NAME, url, events },
    });
  }

  async activateWebhookOrThrow({
    id,
    url,
    events,
  }: Pick<AircallWebhook, 'id' | 'url' | 'events'>): Promise<void> {
    await this.requestOrThrow({
      method: 'PUT',
      path: `${AIRCALL_WEBHOOKS_PATH}/${id}`,
      body: { url, events, active: true },
    });
  }

  async deleteWebhookOrThrow(id: string): Promise<void> {
    await this.requestOrThrow({
      method: 'DELETE',
      path: `${AIRCALL_WEBHOOKS_PATH}/${id}`,
    }).catch((error: unknown) => {
      if (
        error instanceof AircallApiError &&
        error.status === NOT_FOUND_STATUS
      ) {
        return;
      }

      throw error;
    });
  }

  private hasNextPage({ meta }: { meta?: unknown }): boolean {
    return isJsonRecord(meta) && isNonEmptyString(meta.next_page_link);
  }

  private async requestOrThrow({
    method,
    path,
    body,
  }: AircallRequest): Promise<unknown> {
    const request = `${method} ${path}`;
    const response = await fetch(`${AIRCALL_API_BASE_URL}${path}`, {
      method,
      headers: {
        Authorization: `Basic ${Buffer.from(this.apiKey).toString('base64')}`,
        ...(isDefined(body) && { 'Content-Type': 'application/json' }),
      },
      ...(isDefined(body) && { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(AIRCALL_API_REQUEST_TIMEOUT_MILLISECONDS),
    }).catch((error: unknown) => {
      throw new AircallApiError({
        request,
        reason: `could not be reached: ${toErrorMessage(error)}`,
      });
    });

    if (!response.ok) {
      throw new AircallApiError({
        request,
        reason: `answered HTTP ${response.status}`,
        status: response.status,
      });
    }

    try {
      const text = await response.text();

      return isNonEmptyString(text) ? JSON.parse(text) : null;
    } catch (error) {
      throw new AircallApiError({
        request,
        reason: `returned an unreadable response: ${toErrorMessage(error)}`,
      });
    }
  }
}
