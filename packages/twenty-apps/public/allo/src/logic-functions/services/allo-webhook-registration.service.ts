import { isNonEmptyString } from '@sniptt/guards';
import {
  AppConnectionAuthFailedError,
  getConnection,
  kv,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CALL_COMPLETED_TOPIC } from 'src/constants/allo-call-completed-topic.constant';
import {
  AlloApiService,
  type AlloWebhook,
} from 'src/logic-functions/services/allo-api.service';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';
import {
  isAlloNotFoundError,
  isAlloUnauthorizedError,
} from 'src/logic-functions/utils/allo-api-error.util';
import {
  getAlloWebhookConnectionId,
  getAlloWebhookUrlOrThrow,
} from 'src/logic-functions/utils/allo-webhook-url.util';
import { getAlloWebhookRegistrationKey } from 'src/logic-functions/utils/get-allo-webhook-registration-key.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import {
  buildRetryableError,
  rethrowAsRetryable,
  rethrowTransientAsRetryable,
} from 'src/logic-functions/utils/retryable-allo-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export type AlloConnectionProblem =
  | 'NOT_SET_UP_YET'
  | 'NOT_SENDING_CALLS'
  | 'WEBHOOK_DELETED'
  | 'WEBHOOK_DISABLED'
  | 'API_KEY_REJECTED';

export class AlloWebhookRegistrationService {
  private readonly registrationKey: string;
  private readonly failureKey: string;

  constructor(private readonly connectedAccountId: string) {
    this.registrationKey = getAlloWebhookRegistrationKey(connectedAccountId);
    this.failureKey = `allo-webhook-registration-failed:${connectedAccountId}`;
  }

  // Twenty retries the on-connect hook only on RetryableLogicFunctionError
  async registerOrThrow(): Promise<{ webhookId: string }> {
    const webhookUrl = getAlloWebhookUrlOrThrow(
      this.connectedAccountId,
    ).toString();
    const { accessToken } = await getConnection(this.connectedAccountId).catch(
      (error: unknown) => {
        throw error instanceof AppConnectionAuthFailedError
          ? error
          : buildRetryableError({ operation: 'reading the connection', error });
      },
    );

    if (!isNonEmptyString(accessToken)) {
      throw new Error(
        `Allo connection ${this.connectedAccountId} has no API key`,
      );
    }

    const alloApiService = new AlloApiService(accessToken);
    const storedRegistration = parseAlloWebhookRegistration(
      await kv
        .get(this.registrationKey)
        .catch(rethrowAsRetryable('reading the stored registration')),
    );
    const connectionWebhooks = await this.listConnectionWebhooksOrThrow(
      alloApiService,
    ).catch(rethrowTransientAsRetryable('listing webhooks'));
    const reusableWebhooks = connectionWebhooks.filter(
      (webhook) => webhook.isEnabled && webhook.url === webhookUrl,
    );
    const registration = await this.adoptOrCreateWebhookOrThrow({
      alloApiService,
      reusableWebhook:
        reusableWebhooks.find(
          (webhook) => webhook.id === storedRegistration?.webhookId,
        ) ?? reusableWebhooks[0],
      webhookUrl,
    });

    await kv
      .set(this.registrationKey, registration)
      .catch(rethrowAsRetryable('storing the registration'));
    await this.undoIfDisconnectedOrThrow({
      alloApiService,
      webhookId: registration.webhookId,
    });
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
    const registration = parseAlloWebhookRegistration(
      await kv.get(this.registrationKey),
    );

    await kv.delete(this.registrationKey);
    await kv.delete(this.failureKey);

    const apiKeyRead = await this.findApiKeyOrThrow().then(
      (apiKey) => ({ isFailed: false, apiKey, error: null }),
      (error: unknown) => ({ isFailed: true, apiKey: null, error }),
    );
    const leftWebhook = isDefined(registration)
      ? `webhook ${registration.webhookId} of Allo connection ${this.connectedAccountId} is left in Allo`
      : `any webhook of Allo connection ${this.connectedAccountId} is left in Allo`;

    if (apiKeyRead.isFailed && isDefined(registration)) {
      throw new Error(
        `Could not read the Allo connection, so ${leftWebhook}: ${toErrorMessage(apiKeyRead.error)}`,
      );
    }

    if (!isDefined(apiKeyRead.apiKey)) {
      if (!apiKeyRead.isFailed && isDefined(registration)) {
        console.warn(`[allo] ${leftWebhook}: the API key no longer works`);
      }

      return { deletedWebhookCount: 0 };
    }

    const alloApiService = new AlloApiService(apiKeyRead.apiKey);

    try {
      const webhookIds = (
        await this.listConnectionWebhooksOrThrow(alloApiService)
      ).map((webhook) => webhook.id);

      await alloApiService.deleteWebhooksOrThrow(webhookIds);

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

  async removeOnUninstallOrThrow(apiKey: string | null): Promise<number> {
    await kv.delete(this.registrationKey);
    await kv.delete(this.failureKey);

    if (!isNonEmptyString(apiKey)) {
      return 0;
    }

    const alloApiService = new AlloApiService(apiKey);
    const webhookIds = (
      await this.listConnectionWebhooksOrThrow(alloApiService)
    ).map((webhook) => webhook.id);

    await alloApiService.deleteWebhooksOrThrow(webhookIds);

    return webhookIds.length;
  }

  async findProblemOrThrow(): Promise<AlloConnectionProblem | null> {
    const registration = parseAlloWebhookRegistration(
      await kv.get(this.registrationKey),
    );

    // On-connect is queued, and never ran for connections made before it existed
    if (!isDefined(registration)) {
      return isDefined(await kv.get(this.failureKey))
        ? 'NOT_SENDING_CALLS'
        : 'NOT_SET_UP_YET';
    }

    const { accessToken } = await getConnection(this.connectedAccountId);

    if (!isNonEmptyString(accessToken)) {
      throw new Error(
        `Allo connection ${this.connectedAccountId} has no API key`,
      );
    }

    const webhooks = await new AlloApiService(accessToken)
      .listWebhooksOrThrow()
      .catch((error: unknown) => {
        if (isAlloUnauthorizedError(error)) {
          return null;
        }

        throw error;
      });

    if (!isDefined(webhooks)) {
      return 'API_KEY_REJECTED';
    }

    const registeredWebhook = webhooks.find(
      (webhook) => webhook.id === registration.webhookId,
    );

    if (!isDefined(registeredWebhook)) {
      return 'WEBHOOK_DELETED';
    }

    return registeredWebhook.isEnabled ? null : 'WEBHOOK_DISABLED';
  }

  private async adoptOrCreateWebhookOrThrow({
    alloApiService,
    reusableWebhook,
    webhookUrl,
  }: {
    alloApiService: AlloApiService;
    reusableWebhook: AlloWebhook | undefined;
    webhookUrl: string;
  }): Promise<AlloWebhookRegistration> {
    const adoptedSigningSecret = isDefined(reusableWebhook)
      ? await alloApiService
          .getWebhookSigningSecretOrThrow(reusableWebhook.id)
          .catch((error: unknown) =>
            isAlloNotFoundError(error)
              ? null
              : rethrowTransientAsRetryable('reading the webhook secret')(
                  error,
                ),
          )
      : null;

    if (isDefined(reusableWebhook) && isDefined(adoptedSigningSecret)) {
      return {
        webhookId: reusableWebhook.id,
        signingSecret: adoptedSigningSecret,
      };
    }

    const { id, signingSecret } = await alloApiService
      .createWebhookOrThrow({
        url: webhookUrl,
        topics: [ALLO_CALL_COMPLETED_TOPIC],
      })
      .catch(rethrowTransientAsRetryable('creating the webhook'));

    return { webhookId: id, signingSecret };
  }

  // Twenty runs the disconnect hook once, so nothing else would remove what this run registered
  private async undoIfDisconnectedOrThrow({
    alloApiService,
    webhookId,
  }: {
    alloApiService: AlloApiService;
    webhookId: string;
  }): Promise<void> {
    const readFailure = await getConnection(this.connectedAccountId).then(
      ({ accessToken }) =>
        isNonEmptyString(accessToken)
          ? null
          : new Error(
              `Allo connection ${this.connectedAccountId} has no API key`,
            ),
      (error: unknown) => error,
    );

    if (!isDefined(readFailure)) {
      return;
    }

    await kv.delete(this.registrationKey).catch((error: unknown) => {
      console.warn(
        `[allo] Could not remove the stored registration of Allo connection ${this.connectedAccountId} after its connection could not be confirmed: ${toErrorMessage(error)}`,
      );
    });
    await alloApiService
      .deleteWebhooksOrThrow([webhookId])
      .catch((error: unknown) => {
        console.warn(
          `[allo] Could not delete webhook ${webhookId} of Allo connection ${this.connectedAccountId} after its connection could not be confirmed: ${toErrorMessage(error)}`,
        );
      });

    throw buildRetryableError({
      operation: 'confirming the connection after registering its webhook',
      error: readFailure,
    });
  }

  // Allo's listing also finds webhooks created by a run that failed before storing them
  private async listConnectionWebhooksOrThrow(
    alloApiService: AlloApiService,
  ): Promise<AlloWebhook[]> {
    return (await alloApiService.listWebhooksOrThrow()).filter(
      (webhook) =>
        getAlloWebhookConnectionId(webhook.url) === this.connectedAccountId,
    );
  }

  private async findApiKeyOrThrow(): Promise<string | null> {
    try {
      const { accessToken } = await getConnection(this.connectedAccountId);

      return isNonEmptyString(accessToken) ? accessToken : null;
    } catch (error) {
      if (error instanceof AppConnectionAuthFailedError) {
        return null;
      }

      throw error;
    }
  }
}
