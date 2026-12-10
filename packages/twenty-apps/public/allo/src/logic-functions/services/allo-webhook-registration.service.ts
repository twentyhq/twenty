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
import { ALLO_KEY_REJECTED_REASON } from 'src/constants/allo-key-rejected-reason.constant';
import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import { ALLO_WEBHOOK_SETTLE_ATTEMPTS } from 'src/constants/allo-webhook-settle-attempts.constant';
import {
  AlloApiService,
  type AlloWebhook,
} from 'src/logic-functions/services/allo-api.service';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';
import { AlloWebhookRegistrationError } from 'src/logic-functions/types/allo-webhook-registration-error';
import { getAlloConnectionClaimKey } from 'src/logic-functions/utils/get-allo-connection-claim-key.util';
import { getAlloWebhookUrlOrThrow } from 'src/logic-functions/utils/get-allo-webhook-url.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type FailedOperation = { operation: string; error: unknown };

// Twenty retries the on-connect hook only on RetryableLogicFunctionError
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

// Allo may leave created_at empty, so such webhooks rank after every dated one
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
    const webhookUrl = getAlloWebhookUrlOrThrow(
      this.connectedAccountId,
    ).toString();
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

    // Calls already arrive, so a stale webhook left in Allo is not worth failing the job
    await this.deleteWebhooksOrThrow(staleWebhookIds).catch(
      (error: unknown) => {
        console.warn(
          `[allo] Could not delete the stale webhooks of Allo connection ${this.connectedAccountId}: ${toErrorMessage(error)}`,
        );
      },
    );
  }

  // Without the report the connection keeps showing Connected while no call arrives
  private async reportRejectedKeyOrThrow(error: unknown): Promise<void> {
    if (!isAlloKeyRejectedError(error)) {
      return;
    }

    await reportConnectionAuthFailure({
      connectionId: this.connectedAccountId,
      reason: ALLO_KEY_REJECTED_REASON,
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
      remainingAttempts: ALLO_WEBHOOK_SETTLE_ATTEMPTS,
    });
  }

  // Overlapping runs each create a webhook. A run stores its webhook first and calls the others stale only
  // in a listing where its own is still the oldest, so no run deletes the webhook another one stored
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
      .filter(
        (webhook) =>
          webhook.isEnabled &&
          webhook.url === webhookUrl &&
          webhook.topics.includes(ALLO_CALL_COMPLETED_TOPIC),
      )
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

  private async createRegistrationOrThrow(
    webhookUrl: string,
  ): Promise<AlloWebhookRegistration> {
    try {
      const { id, signingSecret } = await (
        await this.getAlloApiServiceOrThrow()
      ).createWebhookOrThrow({
        url: webhookUrl,
        topics: [ALLO_CALL_COMPLETED_TOPIC],
      });

      return { webhookId: id, signingSecret };
    } catch (error) {
      throw toRetryableIfTransient({
        operation: 'creating the webhook',
        error,
      });
    }
  }

  // A listed webhook can be deleted in Allo before its secret is read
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

  // Allo's listing also finds webhooks created by a run that failed before storing them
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

  // A rejected key needs a reconnect; any other read failure may pass on a retry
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
