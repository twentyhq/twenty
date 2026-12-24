import { isNonEmptyString } from '@sniptt/guards';
import { randomUUID } from 'crypto';
import {
  getConnection,
  kv,
  reportConnectionAuthFailure,
} from 'twenty-sdk/logic-function';
import { getServerRouteUrl, isDefined } from 'twenty-sdk/utils';

import {
  AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER,
  AIRCALL_WEBHOOK_EVENTS,
} from 'src/constants/aircall-webhook.constant';
import { AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallApiService } from 'src/logic-functions/services/aircall-api.service';
import { AircallWebhookRegistrationError } from 'src/logic-functions/types/aircall-webhook-registration-error';
import { type AircallWebhookRegistration } from 'src/logic-functions/types/aircall-webhook-registration.type';
import { type AircallWebhookState } from 'src/logic-functions/types/aircall-webhook-state.type';
import { type AircallWebhook } from 'src/logic-functions/types/aircall-webhook.type';
import { getAircallConnectionClaimKey } from 'src/logic-functions/utils/get-aircall-connection-claim-key.util';
import { isAircallKeyRejectedError } from 'src/logic-functions/utils/is-aircall-key-rejected-error.util';
import { isAircallWebhookDelivering } from 'src/logic-functions/utils/is-aircall-webhook-delivering.util';
import { parseAircallWebhookRegistration } from 'src/logic-functions/utils/parse-aircall-webhook-registration.util';
import { settleAllOrThrow } from 'src/logic-functions/utils/settle-all-or-throw.util';

export class AircallWebhookRegistrationService {
  private readonly registrationKey: string;
  private readonly claimKey: string;
  private readonly lastDisconnectKey: string;
  private aircallApiServicePromise?: Promise<AircallApiService>;

  constructor(private readonly connectedAccountId: string) {
    this.registrationKey = `aircall-webhook:${connectedAccountId}`;
    this.claimKey = getAircallConnectionClaimKey(connectedAccountId);
    this.lastDisconnectKey = `aircall-last-disconnect:${connectedAccountId}`;
  }

  async findRegistrationOrThrow(): Promise<AircallWebhookRegistration | null> {
    return parseAircallWebhookRegistration(await kv.get(this.registrationKey));
  }

  async registerOrThrow(): Promise<void> {
    const lastDisconnectId = await kv.get<string>(this.lastDisconnectKey);
    const webhookUrl = this.getWebhookUrlOrThrow();
    const aircallApiService = await this.getAircallApiServiceOrThrow();

    if ((await this.listConnectionWebhooksOrThrow()).length === 0) {
      await aircallApiService.createWebhookOrThrow({
        url: webhookUrl,
        events: AIRCALL_WEBHOOK_EVENTS,
      });
    }

    // Listed again so that overlapping runs, which may each create one, all keep the oldest
    const [webhook, ...duplicateWebhooks] =
      await this.listConnectionWebhooksOrThrow();

    if (!isDefined(webhook)) {
      throw new AircallWebhookRegistrationError({
        message: `Aircall does not list the webhook of connection ${this.connectedAccountId}`,
      });
    }

    if (!isAircallWebhookDelivering({ webhook, webhookUrl })) {
      await aircallApiService.activateWebhookOrThrow({
        id: webhook.id,
        url: webhookUrl,
        events: AIRCALL_WEBHOOK_EVENTS,
      });
    }

    await kv.set(this.registrationKey, {
      webhookId: webhook.id,
      token: webhook.token,
    });
    // Claimed last: a delivery routed here before the token is stored would be dropped
    await kv.set(this.claimKey, undefined, { scope: 'SERVER' });

    await this.assertStillConnectedOrThrow({ lastDisconnectId }).catch(
      async (error: unknown) => {
        await this.revokeOrThrow();

        throw error;
      },
    );

    for (const { id } of duplicateWebhooks) {
      await aircallApiService.deleteWebhookOrThrow(id);
    }
  }

  async disconnectOrThrow(): Promise<void> {
    // The key works until this returns, so a registration started during the first pass needs the second
    await this.markDisconnectedAndRevokeOrThrow().finally(() =>
      this.markDisconnectedAndRevokeOrThrow(),
    );
  }

  async findWebhookStateOrThrow(): Promise<AircallWebhookState> {
    const [registration, claimingWorkspaceId] = await Promise.all([
      this.findRegistrationOrThrow(),
      kv.get(this.claimKey, { scope: 'SERVER' }),
    ]);

    if (!isDefined(registration) || !isDefined(claimingWorkspaceId)) {
      return 'SETUP_INCOMPLETE';
    }

    try {
      const webhook = (await this.listConnectionWebhooksOrThrow()).find(
        ({ id }) => id === registration.webhookId,
      );

      return isDefined(webhook) &&
        isAircallWebhookDelivering({
          webhook,
          webhookUrl: this.getWebhookUrlOrThrow(),
        })
        ? 'DELIVERING'
        : 'NOT_DELIVERING';
    } catch (error) {
      if (!isAircallKeyRejectedError(error)) {
        throw error;
      }

      await this.reportRejectedKeyOrThrow();

      return 'KEY_REJECTED';
    }
  }

  async reportRejectedKeyOrThrow(): Promise<void> {
    await reportConnectionAuthFailure({
      connectionId: this.connectedAccountId,
      reason:
        'Aircall rejected the stored API key. Reconnect Aircall with a new key.',
    });
  }

  private async assertStillConnectedOrThrow({
    lastDisconnectId,
  }: {
    lastDisconnectId: string | null;
  }): Promise<void> {
    await getConnection(this.connectedAccountId);

    if ((await kv.get<string>(this.lastDisconnectKey)) !== lastDisconnectId) {
      throw new AircallWebhookRegistrationError({
        message: `Aircall connection ${this.connectedAccountId} was disconnected during its registration`,
      });
    }
  }

  private async markDisconnectedAndRevokeOrThrow(): Promise<void> {
    await kv
      .set(this.lastDisconnectKey, randomUUID())
      .finally(() => this.revokeOrThrow());
  }

  // Twenty runs the disconnect hook once, so one failure must not stop the other revocations
  private async revokeOrThrow(): Promise<void> {
    await settleAllOrThrow([
      kv.delete(this.claimKey, { scope: 'SERVER' }),
      this.removeRegistrationOrThrow(),
    ]);
  }

  private async removeRegistrationOrThrow(): Promise<void> {
    const registration = await this.findRegistrationOrThrow();

    if (!isDefined(registration)) {
      return;
    }

    await settleAllOrThrow([
      kv.delete(this.registrationKey),
      this.deleteWebhookOrThrow(registration.webhookId),
    ]);
  }

  private async deleteWebhookOrThrow(webhookId: string): Promise<void> {
    const aircallApiService = await this.getAircallApiServiceOrThrow();

    await aircallApiService.deleteWebhookOrThrow(webhookId);
  }

  private getWebhookUrlOrThrow(): string {
    const webhookUrl = new URL(
      getServerRouteUrl(
        AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      ),
    );

    webhookUrl.searchParams.set(
      AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER,
      this.connectedAccountId,
    );

    return webhookUrl.toString();
  }

  // Matched by connection, not by whole address, so a webhook made before the server moved is found
  private async listConnectionWebhooksOrThrow(): Promise<AircallWebhook[]> {
    const aircallApiService = await this.getAircallApiServiceOrThrow();
    const webhooks = await aircallApiService.listWebhooksOldestFirstOrThrow();

    return webhooks.filter(
      ({ url }) =>
        URL.canParse(url) &&
        new URL(url).searchParams.get(
          AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER,
        ) === this.connectedAccountId,
    );
  }

  private getAircallApiServiceOrThrow(): Promise<AircallApiService> {
    this.aircallApiServicePromise ??= this.createAircallApiServiceOrThrow();

    return this.aircallApiServicePromise;
  }

  private async createAircallApiServiceOrThrow(): Promise<AircallApiService> {
    const { accessToken } = await getConnection(this.connectedAccountId);

    if (!isNonEmptyString(accessToken)) {
      throw new AircallWebhookRegistrationError({
        message: `Aircall connection ${this.connectedAccountId} has no API key`,
      });
    }

    return new AircallApiService(accessToken);
  }
}
