import { isNonEmptyString } from '@sniptt/guards';
import {
  AppConnectionAuthFailedError,
  getConnection,
  kv,
  listConnections,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CALL_COMPLETED_TOPIC } from 'src/constants/allo-call-completed-topic.constant';
import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';
import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import {
  AlloApiService,
  type AlloWebhook,
} from 'src/logic-functions/services/allo-api.service';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';
import { AlloWebhookRegistrationError } from 'src/logic-functions/types/allo-webhook-registration-error';
import { getAlloWebhookUrlOrThrow } from 'src/logic-functions/utils/get-allo-webhook-url.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export type AlloConnectionProblem =
  | 'NOT_SET_UP_YET'
  | 'NOT_SENDING_CALLS'
  | 'WEBHOOK_DELETED'
  | 'WEBHOOK_DISABLED'
  | 'WEBHOOK_NOT_SUBSCRIBED'
  | 'WEBHOOK_URL_CHANGED'
  | 'API_KEY_REJECTED';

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

const compareWebhookAge = (
  first: Pick<AlloWebhook, 'id' | 'createdAt'>,
  second: Pick<AlloWebhook, 'id' | 'createdAt'>,
): number =>
  getCreatedTime(first) - getCreatedTime(second) ||
  first.id.localeCompare(second.id);

export class AlloWebhookRegistrationService {
  private readonly registrationKey: string;
  private readonly failureKey: string;
  private apiKeyPromise?: Promise<string | null>;

  constructor(private readonly connectedAccountId: string) {
    this.registrationKey = `allo-webhook:${connectedAccountId}`;
    this.failureKey = `allo-webhook-registration-failed:${connectedAccountId}`;
  }

  async findRegistrationOrThrow(): Promise<AlloWebhookRegistration | null> {
    return parseAlloWebhookRegistration(await kv.get(this.registrationKey));
  }

  async registerOrThrow(): Promise<void> {
    const webhookUrl = getAlloWebhookUrlOrThrow(
      this.connectedAccountId,
    ).toString();
    const registration = await this.adoptOrCreateWebhookOrThrow(webhookUrl);

    await kv.set(this.registrationKey, registration).catch((error: unknown) => {
      throw toRetryableError({ operation: 'storing the registration', error });
    });

    // Twenty runs the disconnect hook once, so nothing else would remove what this run registered
    if (!isDefined(await this.readApiKeyOrThrow())) {
      await this.undoRegistrationOrThrow(registration.webhookId);

      return;
    }

    // The registration works, so a leftover failure flag only costs a wrong health check
    await kv.delete(this.failureKey).catch((error: unknown) => {
      console.warn(
        `[allo] Could not clear the recorded registration failure of Allo connection ${this.connectedAccountId}: ${toErrorMessage(error)}`,
      );
    });

    // A failed job makes onJobFailure flag a connection whose ingest already works
    await this.deleteOtherWebhooksOrThrow(registration.webhookId).catch(
      (error: unknown) => {
        console.warn(
          `[allo] Could not delete the stale webhooks of Allo connection ${this.connectedAccountId}: ${toErrorMessage(error)}`,
        );
      },
    );
  }

  async recordFailureOrThrow(): Promise<void> {
    await kv.set(this.failureKey, true);
  }

  // Twenty runs this once without retries, then clears the key and reruns it keyless on delete
  async disconnectOrThrow(): Promise<void> {
    const registration = await this.findRegistrationOrThrow();

    await kv.delete(this.registrationKey);
    await kv.delete(this.failureKey);

    const leftWebhook = `the webhook of Allo connection ${this.connectedAccountId} (${registration?.webhookId ?? 'not stored'}) may be left in Allo`;

    try {
      if (!isDefined(await this.findApiKeyOrThrow())) {
        if (isDefined(registration)) {
          console.warn(
            `[allo] ${leftWebhook}: the connection or its API key is gone`,
          );
        }

        return;
      }
    } catch (error) {
      if (!isDefined(registration)) {
        return;
      }

      if (error instanceof AppConnectionAuthFailedError) {
        console.warn(`[allo] ${leftWebhook}: the API key no longer works`);

        return;
      }

      throw new AlloWebhookRegistrationError({
        message: `Could not read the Allo connection, so ${leftWebhook}: ${toErrorMessage(error)}`,
      });
    }

    try {
      await (
        await this.getAlloApiServiceOrThrow()
      ).deleteWebhooksOrThrow(
        (await this.listConnectionWebhooksOrThrow()).map(
          (webhook) => webhook.id,
        ),
      );
    } catch (error) {
      if (isAlloKeyRejectedError(error)) {
        console.warn(`[allo] ${leftWebhook}: Allo refused the API key`);

        return;
      }

      throw new AlloWebhookRegistrationError({
        message: `Could not delete the webhook in Allo, so ${leftWebhook}: ${toErrorMessage(error)}`,
      });
    }
  }

  async findProblemOrThrow(): Promise<AlloConnectionProblem | null> {
    const registration = await this.findRegistrationOrThrow();

    // On-connect is queued, so a new connection has nothing registered for a moment
    if (!isDefined(registration)) {
      if (isDefined(await kv.get(this.failureKey))) {
        return 'NOT_SENDING_CALLS';
      }

      return 'NOT_SET_UP_YET';
    }

    try {
      const registeredWebhook = (
        await (await this.getAlloApiServiceOrThrow()).listWebhooksOrThrow()
      ).find((webhook) => webhook.id === registration.webhookId);

      if (!isDefined(registeredWebhook)) {
        return 'WEBHOOK_DELETED';
      }

      if (!registeredWebhook.isEnabled) {
        return 'WEBHOOK_DISABLED';
      }

      if (!registeredWebhook.topics.includes(ALLO_CALL_COMPLETED_TOPIC)) {
        return 'WEBHOOK_NOT_SUBSCRIBED';
      }

      if (
        registeredWebhook.url !==
        getAlloWebhookUrlOrThrow(this.connectedAccountId).toString()
      ) {
        return 'WEBHOOK_URL_CHANGED';
      }

      return null;
    } catch (error) {
      if (
        isAlloKeyRejectedError(error) ||
        error instanceof AppConnectionAuthFailedError
      ) {
        return 'API_KEY_REJECTED';
      }

      throw error;
    }
  }

  private async adoptOrCreateWebhookOrThrow(
    webhookUrl: string,
  ): Promise<AlloWebhookRegistration> {
    const adoptedRegistration = await this.adoptOldestReusableWebhookOrThrow({
      webhookUrl,
    });

    if (isDefined(adoptedRegistration)) {
      return adoptedRegistration;
    }

    const createdRegistration =
      await this.createRegistrationOrThrow(webhookUrl);

    // Overlapping runs each create a webhook, and keeping the oldest makes them all keep the same one
    return (
      (await this.adoptOldestReusableWebhookOrThrow({
        webhookUrl,
        createdRegistration,
      })) ?? createdRegistration
    );
  }

  private async adoptOldestReusableWebhookOrThrow({
    webhookUrl,
    createdRegistration,
  }: {
    webhookUrl: string;
    createdRegistration?: AlloWebhookRegistration;
  }): Promise<AlloWebhookRegistration | null> {
    const oldestWebhook = (await this.listConnectionWebhooksOrThrow())
      .filter(
        (webhook) =>
          webhook.isEnabled &&
          webhook.url === webhookUrl &&
          webhook.topics.includes(ALLO_CALL_COMPLETED_TOPIC),
      )
      .sort(compareWebhookAge)[0];

    if (!isDefined(oldestWebhook)) {
      return null;
    }

    if (oldestWebhook.id === createdRegistration?.webhookId) {
      return createdRegistration;
    }

    const signingSecret = await this.findSigningSecretOrThrow(oldestWebhook.id);

    if (!isDefined(signingSecret)) {
      return null;
    }

    return { webhookId: oldestWebhook.id, signingSecret };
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

  private async undoRegistrationOrThrow(webhookId: string): Promise<void> {
    const warnUndoFailure = (error: unknown) => {
      console.warn(
        `[allo] Could not fully remove webhook ${webhookId} of disconnected Allo connection ${this.connectedAccountId}: ${toErrorMessage(error)}`,
      );
    };

    await kv.delete(this.registrationKey).catch(warnUndoFailure);
    await kv.delete(this.failureKey).catch(warnUndoFailure);
    await (
      await this.getAlloApiServiceOrThrow()
    )
      .deleteWebhooksOrThrow([webhookId])
      .catch(warnUndoFailure);
  }

  private async deleteOtherWebhooksOrThrow(
    keptWebhookId: string,
  ): Promise<void> {
    await (
      await this.getAlloApiServiceOrThrow()
    ).deleteWebhooksOrThrow(
      (await this.listConnectionWebhooksOrThrow())
        .map((webhook) => webhook.id)
        .filter((webhookId) => webhookId !== keptWebhookId),
    );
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

  // Read once per run, so the undo can still delete the webhook once the connection is gone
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

      if (await this.isConnectionGone()) {
        return null;
      }

      throw toRetryableError({ operation: 'reading the connection', error });
    }
  }

  // getConnection has no typed error for a disconnected or deleted connection, but the listing leaves both out
  private async isConnectionGone(): Promise<boolean> {
    try {
      const connections = await listConnections({
        providerName: ALLO_CONNECTION_PROVIDER_NAME,
      });

      return !connections.some(
        (connection) => connection.id === this.connectedAccountId,
      );
    } catch {
      return false;
    }
  }
}
