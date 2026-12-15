import { isNonEmptyString } from '@sniptt/guards';
import {
  AppConnectionAuthFailedError,
  getConnection,
  kv,
  reportConnectionAuthFailure,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CALL_COMPLETED_TOPIC } from 'src/constants/allo-call-completed-topic.constant';
import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import { ALLO_WEBHOOK_TOPICS } from 'src/constants/allo-webhook-topics.constant';
import {
  AlloApiService,
  type AlloWebhook,
} from 'src/logic-functions/services/allo-api.service';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';
import { type AlloWebhookState } from 'src/logic-functions/types/allo-webhook-state.type';
import { AlloWebhookRegistrationError } from 'src/logic-functions/types/allo-webhook-registration-error';
import { getAlloConnectionClaimKey } from 'src/logic-functions/utils/get-allo-connection-claim-key.util';
import { getAlloWebhookRouteUrlOrThrow } from 'src/logic-functions/utils/get-allo-webhook-route-url.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type FailedOperation = { operation: string; error: unknown };

const toRetryableError = ({
  operation,
  error,
}: FailedOperation): RetryableLogicFunctionError =>
  new RetryableLogicFunctionError(
    `[allo] ${operation} failed: ${toErrorMessage(error)}`,
  );

const toRetryableIfTransient = ({
  operation,
  error,
}: FailedOperation): unknown => {
  const isTransient =
    error instanceof AlloUnreachableError ||
    (error instanceof AlloApiError &&
      (error.status === 429 || error.status >= 500));

  if (!isTransient) {
    return error;
  }

  return toRetryableError({ operation, error });
};

// Allo may omit created_at: an undated webhook sorts last, so one known to be older is kept
const getCreatedTime = ({
  createdAt,
}: Pick<AlloWebhook, 'createdAt'>): number =>
  isDefined(createdAt) ? Date.parse(createdAt) : Number.POSITIVE_INFINITY;

export class AlloWebhookRegistrationService {
  private readonly registrationKey: string;
  private apiKeyPromise?: Promise<string | null>;

  constructor(private readonly connectedAccountId: string) {
    this.registrationKey = `allo-webhook:${connectedAccountId}`;
  }

  async findRegistrationOrThrow(): Promise<AlloWebhookRegistration | null> {
    return parseAlloWebhookRegistration(await kv.get(this.registrationKey));
  }

  async registerOrThrow(): Promise<void> {
    const webhookUrl = this.getWebhookUrlOrThrow();
    const staleWebhookIds = await this.settleOnOneWebhookOrThrow(
      webhookUrl,
    ).catch(async (error: unknown) => {
      await this.reportRejectedKeyOrThrow(error);

      throw error;
    });

    // Claimed last: a delivery routed here before the secret is stored would be refused for good
    await kv
      .set(getAlloConnectionClaimKey(this.connectedAccountId), undefined, {
        scope: 'SERVER',
      })
      .catch((error: unknown) => {
        throw toRetryableError({ operation: 'claiming the connection', error });
      });

    // A disconnect during this run found nothing to remove, so what it would have removed is removed here
    await this.readApiKeyOrThrow().catch(async (error: unknown) => {
      await this.disconnectOrThrow();

      throw error;
    });

    // Calls already arrive, so a stale webhook left in Allo is not worth failing the job
    await this.deleteWebhooksOrThrow(staleWebhookIds).catch(
      (error: unknown) => {
        console.warn(
          `[allo] Could not delete the stale webhooks of Allo connection ${this.connectedAccountId}: ${toErrorMessage(error)}`,
        );
      },
    );
  }

  async disconnectOrThrow(): Promise<void> {
    // Twenty runs this hook once, so each way of refusing deliveries is tried even when the other fails
    const removals = await Promise.allSettled([
      this.removeRegisteredWebhookOrThrow(),
      kv.delete(getAlloConnectionClaimKey(this.connectedAccountId), {
        scope: 'SERVER',
      }),
    ]);

    for (const removal of removals) {
      if (removal.status === 'rejected') {
        throw removal.reason;
      }
    }
  }

  async findWebhookStateOrThrow(): Promise<AlloWebhookState> {
    const [registration, claim] = await Promise.all([
      this.findRegistrationOrThrow(),
      kv.get(getAlloConnectionClaimKey(this.connectedAccountId), {
        scope: 'SERVER',
      }),
    ]);

    if (!isDefined(registration) || !isDefined(claim)) {
      return 'SETUP_INCOMPLETE';
    }

    const webhookUrl = this.getWebhookUrlOrThrow();
    const connectionWebhooks = await this.listConnectionWebhooksOrThrow().catch(
      async (error: unknown) => {
        if (!isAlloKeyRejectedError(error)) {
          throw error;
        }

        await this.reportRejectedKeyOrThrow(error);

        return null;
      },
    );

    if (!isDefined(connectionWebhooks)) {
      return 'KEY_REJECTED';
    }

    const storedWebhook = connectionWebhooks.find(
      (webhook) =>
        webhook.id === registration.webhookId &&
        this.isReusableWebhook({
          webhook,
          webhookUrl,
          requiredTopics: [ALLO_CALL_COMPLETED_TOPIC],
        }),
    );

    if (!isDefined(storedWebhook)) {
      return 'NOT_DELIVERING';
    }

    if (this.isReusableWebhook({ webhook: storedWebhook, webhookUrl })) {
      return 'DELIVERING';
    }

    return this.addMissingTopicsOrThrow(storedWebhook.id);
  }

  // Connections made before call.answered was subscribed get it without a reconnect
  private async addMissingTopicsOrThrow(
    webhookId: string,
  ): Promise<AlloWebhookState> {
    try {
      await (
        await this.getAlloApiServiceOrThrow()
      ).updateWebhookTopicsOrThrow({ webhookId, topics: ALLO_WEBHOOK_TOPICS });

      return 'DELIVERING';
    } catch (error) {
      if (isAlloKeyRejectedError(error)) {
        await this.reportRejectedKeyOrThrow(error);

        return 'KEY_REJECTED';
      }

      console.warn(
        `[allo] Could not add the missing topics to webhook ${webhookId} of Allo connection ${this.connectedAccountId}: ${toErrorMessage(error)}`,
      );

      return 'DELIVERING_WITHOUT_ANSWERS';
    }
  }

  private async removeRegisteredWebhookOrThrow(): Promise<void> {
    const registration = await this.findRegistrationOrThrow();

    if (!isDefined(registration)) {
      return;
    }

    await kv.delete(this.registrationKey);
    await this.deleteWebhooksOrThrow([registration.webhookId]).catch(
      (error: unknown) => {
        // Nothing retries the hook, so this line is the only record of the webhook left in Allo
        console.error(
          `[allo] Left webhook ${registration.webhookId} of Allo connection ${this.connectedAccountId} in Allo: ${toErrorMessage(error)}`,
        );

        throw error;
      },
    );
  }

  private getWebhookUrlOrThrow(): string {
    const webhookUrl = getAlloWebhookRouteUrlOrThrow();

    webhookUrl.searchParams.set(
      ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER,
      this.connectedAccountId,
    );

    return webhookUrl.toString();
  }

  private async reportRejectedKeyOrThrow(error: unknown): Promise<void> {
    if (!isAlloKeyRejectedError(error)) {
      return;
    }

    await reportConnectionAuthFailure({
      connectionId: this.connectedAccountId,
      reason:
        'Allo rejected the stored API key. Reconnect Allo with a new key.',
    }).catch((reportError: unknown) => {
      throw toRetryableError({
        operation: 'reporting the rejected key',
        error: reportError,
      });
    });
  }

  private async settleOnOneWebhookOrThrow(
    webhookUrl: string,
  ): Promise<string[]> {
    const registration =
      (await this.findOldestReusableRegistrationOrThrow({
        webhookUrl,
        connectionWebhooks: await this.listConnectionWebhooksOrThrow(),
      })) ?? (await this.createRegistrationOrThrow(webhookUrl));

    return this.storeOldestRegistrationOrThrow({
      webhookUrl,
      registration,
      remainingAttempts: 3,
    });
  }

  // Overlapping runs each create a webhook, so one deletes the others only once its stored one is listed as the oldest
  private async storeOldestRegistrationOrThrow({
    webhookUrl,
    registration,
    remainingAttempts,
  }: {
    webhookUrl: string;
    registration: AlloWebhookRegistration;
    remainingAttempts: number;
  }): Promise<string[]> {
    await kv.set(this.registrationKey, registration).catch((error: unknown) => {
      throw toRetryableError({ operation: 'storing the registration', error });
    });

    const connectionWebhooks = await this.listConnectionWebhooksOrThrow();
    const oldestRegistration = await this.findOldestReusableRegistrationOrThrow(
      { webhookUrl, connectionWebhooks, knownRegistration: registration },
    );

    if (oldestRegistration?.webhookId === registration.webhookId) {
      return connectionWebhooks
        .map((webhook) => webhook.id)
        .filter((webhookId) => webhookId !== registration.webhookId);
    }

    if (!isDefined(oldestRegistration) || remainingAttempts <= 1) {
      throw toRetryableError({
        operation: 'settling on one webhook',
        error: new AlloWebhookRegistrationError({
          message: `The webhooks of Allo connection ${this.connectedAccountId} kept changing`,
        }),
      });
    }

    return this.storeOldestRegistrationOrThrow({
      webhookUrl,
      registration: oldestRegistration,
      remainingAttempts: remainingAttempts - 1,
    });
  }

  private async findOldestReusableRegistrationOrThrow({
    webhookUrl,
    connectionWebhooks,
    knownRegistration,
  }: {
    webhookUrl: string;
    connectionWebhooks: AlloWebhook[];
    knownRegistration?: AlloWebhookRegistration;
  }): Promise<AlloWebhookRegistration | null> {
    const reusableWebhooksOldestFirst = connectionWebhooks
      .filter((webhook) => this.isReusableWebhook({ webhook, webhookUrl }))
      .sort(
        (first, second) =>
          getCreatedTime(first) - getCreatedTime(second) ||
          first.id.localeCompare(second.id),
      );

    for (const webhook of reusableWebhooksOldestFirst) {
      if (webhook.id === knownRegistration?.webhookId) {
        return knownRegistration;
      }

      const signingSecret = await this.findSigningSecretOrThrow(webhook.id);

      if (isDefined(signingSecret)) {
        return { webhookId: webhook.id, signingSecret };
      }
    }

    return null;
  }

  private isReusableWebhook({
    webhook,
    webhookUrl,
    requiredTopics = ALLO_WEBHOOK_TOPICS,
  }: {
    webhook: Pick<AlloWebhook, 'isEnabled' | 'url' | 'topics'>;
    webhookUrl: string;
    requiredTopics?: string[];
  }): boolean {
    return (
      webhook.isEnabled &&
      webhook.url === webhookUrl &&
      requiredTopics.every((topic) => webhook.topics.includes(topic))
    );
  }

  private async createRegistrationOrThrow(
    webhookUrl: string,
  ): Promise<AlloWebhookRegistration> {
    try {
      const { id, signingSecret } = await (
        await this.getAlloApiServiceOrThrow()
      ).createWebhookOrThrow({
        url: webhookUrl,
        topics: ALLO_WEBHOOK_TOPICS,
      });

      return { webhookId: id, signingSecret };
    } catch (error) {
      throw toRetryableIfTransient({
        operation: 'creating the webhook',
        error,
      });
    }
  }

  private async findSigningSecretOrThrow(
    webhookId: string,
  ): Promise<string | null> {
    try {
      return await (
        await this.getAlloApiServiceOrThrow()
      ).getWebhookSigningSecretOrThrow(webhookId);
    } catch (error) {
      if (isAlloNotFoundError(error)) {
        return null;
      }

      throw toRetryableIfTransient({
        operation: 'reading the webhook secret',
        error,
      });
    }
  }

  private async deleteWebhooksOrThrow(webhookIds: string[]): Promise<void> {
    await (
      await this.getAlloApiServiceOrThrow()
    ).deleteWebhooksOrThrow(webhookIds);
  }

  private async listConnectionWebhooksOrThrow(): Promise<AlloWebhook[]> {
    try {
      return (
        await (await this.getAlloApiServiceOrThrow()).listWebhooksOrThrow()
      ).filter(
        (webhook) =>
          this.getWebhookConnectionIdOrNull(webhook) ===
          this.connectedAccountId,
      );
    } catch (error) {
      throw toRetryableIfTransient({ operation: 'listing webhooks', error });
    }
  }

  private getWebhookConnectionIdOrNull({
    url,
  }: Pick<AlloWebhook, 'url'>): string | null {
    if (!URL.canParse(url)) {
      return null;
    }

    return new URL(url).searchParams.get(
      ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER,
    );
  }

  private async getAlloApiServiceOrThrow(): Promise<AlloApiService> {
    const apiKey = await this.findApiKeyOrThrow();

    if (!isDefined(apiKey)) {
      throw new AlloWebhookRegistrationError({
        message: `Allo connection ${this.connectedAccountId} has no API key`,
      });
    }

    return new AlloApiService(apiKey);
  }

  private findApiKeyOrThrow(): Promise<string | null> {
    this.apiKeyPromise ??= this.readApiKeyOrThrow();

    return this.apiKeyPromise;
  }

  private async readApiKeyOrThrow(): Promise<string | null> {
    try {
      const { accessToken } = await getConnection(this.connectedAccountId);

      return isNonEmptyString(accessToken) ? accessToken : null;
    } catch (error) {
      if (error instanceof AppConnectionAuthFailedError) {
        throw error;
      }

      throw toRetryableError({ operation: 'reading the connection', error });
    }
  }
}
