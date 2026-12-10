import { isNonEmptyString } from '@sniptt/guards';
import {
  AppConnectionAuthFailedError,
  getConnection,
  kv,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CALL_COMPLETED_TOPIC } from 'src/constants/allo-call-completed-topic.constant';
import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import {
  AlloApiService,
  type AlloWebhook,
} from 'src/logic-functions/services/allo-api.service';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { isAlloUnauthorizedError } from 'src/logic-functions/utils/is-allo-unauthorized-error.util';
import { getAlloWebhookUrlOrThrow } from 'src/logic-functions/utils/get-allo-webhook-url.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export type AlloConnectionProblem =
  | 'NOT_SET_UP_YET'
  | 'NOT_SENDING_CALLS'
  | 'WEBHOOK_DELETED'
  | 'WEBHOOK_DISABLED'
  | 'API_KEY_REJECTED';

const buildRetryableError = ({
  operation,
  error,
}: {
  operation: string;
  error: unknown;
}): RetryableLogicFunctionError =>
  Object.assign(
    new RetryableLogicFunctionError(
      `[allo] ${operation} failed: ${toErrorMessage(error)}`,
    ),
    { cause: error },
  );

const isTransientAlloError = (error: unknown): boolean =>
  error instanceof AlloUnreachableError ||
  (error instanceof AlloApiError &&
    (error.status === 429 || error.status >= 500));

export class AlloWebhookRegistrationService {
  private readonly registrationKey: string;
  private readonly failureKey: string;
  private alloApiService?: Promise<AlloApiService>;

  constructor(private readonly connectedAccountId: string) {
    this.registrationKey = `allo-webhook:${connectedAccountId}`;
    this.failureKey = `allo-webhook-registration-failed:${connectedAccountId}`;
  }

  async findRegistrationOrThrow(): Promise<AlloWebhookRegistration | null> {
    return parseAlloWebhookRegistration(await kv.get(this.registrationKey));
  }

  // Twenty retries the on-connect hook only on RetryableLogicFunctionError
  async registerOrThrow(): Promise<{ webhookId: string }> {
    const webhookUrl = getAlloWebhookUrlOrThrow(
      this.connectedAccountId,
    ).toString();
    const alloApiService = await this.getAlloApiServiceOrThrow();
    const storedRegistration = await this.findRegistrationOrThrow().catch(
      (error: unknown) => {
        throw buildRetryableError({
          operation: 'reading the stored registration',
          error,
        });
      },
    );
    const connectionWebhooks = await this.listConnectionWebhooksOrThrow();
    const reusableWebhooks = connectionWebhooks.filter(
      (webhook) => webhook.isEnabled && webhook.url === webhookUrl,
    );
    const registration = await this.adoptOrCreateWebhookOrThrow({
      reusableWebhook:
        reusableWebhooks.find(
          (webhook) => webhook.id === storedRegistration?.webhookId,
        ) ?? reusableWebhooks[0],
      webhookUrl,
    });

    await kv.set(this.registrationKey, registration).catch((error: unknown) => {
      throw buildRetryableError({
        operation: 'storing the registration',
        error,
      });
    });
    await this.undoIfDisconnectedOrThrow(registration.webhookId);
    await kv.delete(this.failureKey).catch((error: unknown) => {
      console.warn(
        `[allo] Could not clear the recorded registration failure of Allo connection ${this.connectedAccountId}: ${toErrorMessage(error)}`,
      );
    });

    const staleWebhookIds = connectionWebhooks
      .map((webhook) => webhook.id)
      .filter((webhookId) => webhookId !== registration.webhookId);

    // A failed job makes onJobFailure flag a connection whose ingest already works
    await alloApiService
      .deleteWebhooksOrThrow(staleWebhookIds)
      .catch((error: unknown) => {
        console.warn(
          `[allo] Could not delete stale webhooks ${staleWebhookIds.join(', ')} of Allo connection ${this.connectedAccountId}: ${toErrorMessage(error)}`,
        );
      });

    return { webhookId: registration.webhookId };
  }

  async recordFailureOrThrow(): Promise<void> {
    await kv.set(this.failureKey, true);
  }

  // Twenty runs this once without retries, then clears the key and reruns it keyless on delete
  async disconnectOrThrow(): Promise<{ deletedWebhookCount: number }> {
    const registration = await this.findRegistrationOrThrow();

    await kv.delete(this.registrationKey);
    await kv.delete(this.failureKey);

    const leftWebhook = isDefined(registration)
      ? `webhook ${registration.webhookId} of Allo connection ${this.connectedAccountId} is left in Allo`
      : `any webhook of Allo connection ${this.connectedAccountId} is left in Allo`;

    try {
      if (!isDefined(await this.findApiKeyOrThrow())) {
        if (isDefined(registration)) {
          console.warn(`[allo] ${leftWebhook}: the connection has no API key`);
        }

        return { deletedWebhookCount: 0 };
      }
    } catch (error) {
      if (!isDefined(registration)) {
        return { deletedWebhookCount: 0 };
      }

      if (error instanceof AppConnectionAuthFailedError) {
        console.warn(`[allo] ${leftWebhook}: the API key no longer works`);

        return { deletedWebhookCount: 0 };
      }

      throw new Error(
        `Could not read the Allo connection, so ${leftWebhook}: ${toErrorMessage(error)}`,
      );
    }

    try {
      const webhookIds = (await this.listConnectionWebhooksOrThrow()).map(
        (webhook) => webhook.id,
      );

      await (
        await this.getAlloApiServiceOrThrow()
      ).deleteWebhooksOrThrow(webhookIds);

      return { deletedWebhookCount: webhookIds.length };
    } catch (error) {
      if (isAlloUnauthorizedError(error)) {
        console.warn(`[allo] ${leftWebhook}: Allo refused the API key`);

        return { deletedWebhookCount: 0 };
      }

      throw new Error(
        `Could not delete the webhook in Allo, so ${leftWebhook}: ${toErrorMessage(error)}`,
      );
    }
  }

  async removeOnUninstallOrThrow(): Promise<number> {
    await kv.delete(this.registrationKey);
    await kv.delete(this.failureKey);

    if (!isDefined(await this.findApiKeyOrThrow())) {
      return 0;
    }

    const webhookIds = (await this.listConnectionWebhooksOrThrow()).map(
      (webhook) => webhook.id,
    );

    await (
      await this.getAlloApiServiceOrThrow()
    ).deleteWebhooksOrThrow(webhookIds);

    return webhookIds.length;
  }

  async findProblemOrThrow(): Promise<AlloConnectionProblem | null> {
    const registration = await this.findRegistrationOrThrow();

    // On-connect is queued, so a new connection has nothing registered for a moment
    if (!isDefined(registration)) {
      return isDefined(await kv.get(this.failureKey))
        ? 'NOT_SENDING_CALLS'
        : 'NOT_SET_UP_YET';
    }

    const alloApiService = await this.getAlloApiServiceOrThrow();

    try {
      const registeredWebhook = (
        await alloApiService.listWebhooksOrThrow()
      ).find((webhook) => webhook.id === registration.webhookId);

      if (!isDefined(registeredWebhook)) {
        return 'WEBHOOK_DELETED';
      }

      return registeredWebhook.isEnabled ? null : 'WEBHOOK_DISABLED';
    } catch (error) {
      if (isAlloUnauthorizedError(error)) {
        return 'API_KEY_REJECTED';
      }

      throw error;
    }
  }

  private async adoptOrCreateWebhookOrThrow({
    reusableWebhook,
    webhookUrl,
  }: {
    reusableWebhook: AlloWebhook | undefined;
    webhookUrl: string;
  }): Promise<AlloWebhookRegistration> {
    const alloApiService = await this.getAlloApiServiceOrThrow();

    try {
      const adoptedSigningSecret = isDefined(reusableWebhook)
        ? await alloApiService.getWebhookSigningSecretOrThrow(
            reusableWebhook.id,
          )
        : null;

      if (isDefined(reusableWebhook) && isDefined(adoptedSigningSecret)) {
        return {
          webhookId: reusableWebhook.id,
          signingSecret: adoptedSigningSecret,
        };
      }
    } catch (error) {
      if (!isAlloNotFoundError(error)) {
        throw isTransientAlloError(error)
          ? buildRetryableError({
              operation: 'reading the webhook secret',
              error,
            })
          : error;
      }
    }

    try {
      const { id, signingSecret } = await alloApiService.createWebhookOrThrow({
        url: webhookUrl,
        topics: [ALLO_CALL_COMPLETED_TOPIC],
      });

      return { webhookId: id, signingSecret };
    } catch (error) {
      throw isTransientAlloError(error)
        ? buildRetryableError({ operation: 'creating the webhook', error })
        : error;
    }
  }

  // Twenty runs the disconnect hook once, so nothing else would remove what this run registered
  private async undoIfDisconnectedOrThrow(webhookId: string): Promise<void> {
    const apiKey = await this.findApiKeyOrThrow().catch(() => null);

    if (isDefined(apiKey)) {
      return;
    }

    await kv.delete(this.registrationKey).catch((error: unknown) => {
      console.warn(
        `[allo] Could not remove the stored registration of Allo connection ${this.connectedAccountId} after it was disconnected: ${toErrorMessage(error)}`,
      );
    });
    await (
      await this.getAlloApiServiceOrThrow()
    )
      .deleteWebhooksOrThrow([webhookId])
      .catch((error: unknown) => {
        console.warn(
          `[allo] Could not delete webhook ${webhookId} of Allo connection ${this.connectedAccountId} after it was disconnected: ${toErrorMessage(error)}`,
        );
      });

    throw new RetryableLogicFunctionError(
      `[allo] Allo connection ${this.connectedAccountId} could not be read again after registering its webhook`,
    );
  }

  // Allo's listing also finds webhooks created by a run that failed before storing them
  private async listConnectionWebhooksOrThrow(): Promise<AlloWebhook[]> {
    try {
      const webhooks = await (
        await this.getAlloApiServiceOrThrow()
      ).listWebhooksOrThrow();

      return webhooks.filter(
        (webhook) =>
          this.getWebhookConnectionIdOrNull(webhook) ===
          this.connectedAccountId,
      );
    } catch (error) {
      throw isTransientAlloError(error)
        ? buildRetryableError({ operation: 'listing webhooks', error })
        : error;
    }
  }

  private getWebhookConnectionIdOrNull({
    url,
  }: Pick<AlloWebhook, 'url'>): string | null {
    try {
      return new URL(url).searchParams.get(
        ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER,
      );
    } catch {
      return null;
    }
  }

  // Cached so the undo can still delete the webhook once the connection is gone
  private getAlloApiServiceOrThrow(): Promise<AlloApiService> {
    this.alloApiService ??= this.findApiKeyOrThrow().then((apiKey) => {
      if (!isDefined(apiKey)) {
        throw new Error(
          `Allo connection ${this.connectedAccountId} has no API key`,
        );
      }

      return new AlloApiService(apiKey);
    });

    return this.alloApiService;
  }

  // A rejected key needs a reconnect; any other read failure may pass on a retry
  private async findApiKeyOrThrow(): Promise<string | null> {
    try {
      const { accessToken } = await getConnection(this.connectedAccountId);

      return isNonEmptyString(accessToken) ? accessToken : null;
    } catch (error) {
      throw error instanceof AppConnectionAuthFailedError
        ? error
        : buildRetryableError({ operation: 'reading the connection', error });
    }
  }
}
