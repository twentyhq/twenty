import { isNonEmptyString } from '@sniptt/guards';
import { randomUUID } from 'crypto';
import {
  getConnection,
  kv,
  listConnections,
  reportConnectionAuthFailure,
} from 'twenty-sdk/logic-function';
import { getServerRouteUrl, isDefined } from 'twenty-sdk/utils';

import { AIRCALL_CONNECTION_PROVIDER_NAME } from 'src/constants/aircall-connection-provider-name.constant';
import {
  AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER,
  AIRCALL_WEBHOOK_EVENTS,
  AIRCALL_WEBHOOK_SETUP_QUERY_PARAMETER,
} from 'src/constants/aircall-webhook.constant';
import { AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallApiService } from 'src/logic-functions/services/aircall-api.service';
import { AircallWebhookRegistrationError } from 'src/logic-functions/types/aircall-webhook-registration-error';
import { type AircallWebhookRegistration } from 'src/logic-functions/types/aircall-webhook-registration.type';
import { type AircallWebhookState } from 'src/logic-functions/types/aircall-webhook-state.type';
import { type AircallWebhook } from 'src/logic-functions/types/aircall-webhook.type';
import { getAircallConnectionClaimKey } from 'src/logic-functions/utils/get-aircall-connection-claim-key.util';
import { hasQueryParameter } from 'src/logic-functions/utils/has-query-parameter.util';
import { isAircallKeyRejectedError } from 'src/logic-functions/utils/is-aircall-key-rejected-error.util';
import { isAircallWebhookDelivering } from 'src/logic-functions/utils/is-aircall-webhook-delivering.util';
import { parseAircallWebhookRegistration } from 'src/logic-functions/utils/parse-aircall-webhook-registration.util';
import { settleAllOrThrow } from 'src/logic-functions/utils/settle-all-or-throw.util';

const FIRST_SETUP_ID = 'first';

// Every disconnect starts a new setup with its own webhook, token and claim, so late work on an old setup never touches the current one
export class AircallWebhookRegistrationService {
  private readonly currentSetupKey: string;
  private aircallApiServicePromise?: Promise<AircallApiService>;

  constructor(private readonly connectedAccountId: string) {
    this.currentSetupKey = `aircall-setup:${connectedAccountId}`;
  }

  async findRegistrationOrThrow(
    setupId: string,
  ): Promise<AircallWebhookRegistration | null> {
    return parseAircallWebhookRegistration(
      await kv.get(this.getRegistrationKey(setupId)),
    );
  }

  async isConnectedOrThrow(): Promise<boolean> {
    const connections = await listConnections({
      providerName: AIRCALL_CONNECTION_PROVIDER_NAME,
    });

    return connections.some(({ id }) => id === this.connectedAccountId);
  }

  async registerOrThrow(): Promise<void> {
    const setupId = await this.getCurrentSetupIdOrThrow();
    const webhookUrl = this.getWebhookUrlOrThrow(setupId);
    const aircallApiService = await this.getAircallApiServiceOrThrow();

    const { currentWebhooks: existingWebhooks } =
      await this.listConnectionWebhooksOrThrow(setupId);

    if (existingWebhooks.length === 0) {
      await aircallApiService.createWebhookOrThrow({
        url: webhookUrl,
        events: AIRCALL_WEBHOOK_EVENTS,
      });
    }

    // Listed again so that overlapping runs, which may each create one, all keep the oldest
    const {
      currentWebhooks: [webhook, ...duplicateWebhooks],
      previousWebhooks,
    } = await this.listConnectionWebhooksOrThrow(setupId);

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

    await kv.set(this.getRegistrationKey(setupId), {
      webhookId: webhook.id,
      token: webhook.token,
    });
    // Claimed last: a delivery routed here before the token is stored would be dropped
    await kv.set(this.getClaimKey(setupId), undefined, { scope: 'SERVER' });

    await this.assertStillConnectedOrThrow(setupId).catch(
      async (error: unknown) => {
        await this.revokeOrThrow(setupId);

        throw error;
      },
    );

    for (const { id } of [...duplicateWebhooks, ...previousWebhooks]) {
      await aircallApiService.deleteWebhookOrThrow(id);
    }
  }

  async disconnectOrThrow(): Promise<void> {
    // The key works until this returns, so a registration started during the first pass needs the second
    await this.replaceAndRevokeSetupOrThrow().finally(() =>
      this.replaceAndRevokeSetupOrThrow(),
    );
  }

  async findWebhookStateOrThrow(): Promise<AircallWebhookState> {
    const setupId = await this.getCurrentSetupIdOrThrow();
    const [registration, claimingWorkspaceId] = await Promise.all([
      this.findRegistrationOrThrow(setupId),
      kv.get(this.getClaimKey(setupId), { scope: 'SERVER' }),
    ]);

    if (!isDefined(registration) || !isDefined(claimingWorkspaceId)) {
      return 'SETUP_INCOMPLETE';
    }

    try {
      const { currentWebhooks } =
        await this.listConnectionWebhooksOrThrow(setupId);
      const webhook = currentWebhooks.find(
        ({ id }) => id === registration.webhookId,
      );

      if (!isDefined(webhook)) {
        return 'NOT_DELIVERING';
      }

      const isDelivering = isAircallWebhookDelivering({
        webhook,
        webhookUrl: this.getWebhookUrlOrThrow(setupId),
      });

      return isDelivering ? 'DELIVERING' : 'NOT_DELIVERING';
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

  // Twenty runs the disconnect hook once, so one failure must not stop the other revocations
  async revokeOrThrow(setupId: string): Promise<void> {
    await settleAllOrThrow([
      kv.delete(this.getClaimKey(setupId), { scope: 'SERVER' }),
      this.removeRegistrationOrThrow(setupId),
    ]);
  }

  private async getCurrentSetupIdOrThrow(): Promise<string> {
    return (await kv.get<string>(this.currentSetupKey)) ?? FIRST_SETUP_ID;
  }

  private getRegistrationKey(setupId: string): string {
    return `aircall-webhook:${this.connectedAccountId}:${setupId}`;
  }

  private getClaimKey(setupId: string): string {
    return getAircallConnectionClaimKey({
      connectedAccountId: this.connectedAccountId,
      setupId,
    });
  }

  private async assertStillConnectedOrThrow(setupId: string): Promise<void> {
    await getConnection(this.connectedAccountId);

    if ((await this.getCurrentSetupIdOrThrow()) !== setupId) {
      throw new AircallWebhookRegistrationError({
        message: `Aircall connection ${this.connectedAccountId} was disconnected during its registration`,
      });
    }
  }

  private async replaceAndRevokeSetupOrThrow(): Promise<void> {
    const setupId = await this.getCurrentSetupIdOrThrow();

    await kv
      .set(this.currentSetupKey, randomUUID())
      .finally(() => this.revokeOrThrow(setupId));
  }

  private async removeRegistrationOrThrow(setupId: string): Promise<void> {
    const registration = await this.findRegistrationOrThrow(setupId);

    if (!isDefined(registration)) {
      return;
    }

    await settleAllOrThrow([
      kv.delete(this.getRegistrationKey(setupId)),
      this.deleteWebhookOrThrow(registration.webhookId),
    ]);
  }

  private async deleteWebhookOrThrow(webhookId: string): Promise<void> {
    const aircallApiService = await this.getAircallApiServiceOrThrow();

    await aircallApiService.deleteWebhookOrThrow(webhookId);
  }

  private getWebhookUrlOrThrow(setupId: string): string {
    const webhookUrl = new URL(
      getServerRouteUrl(
        AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      ),
    );

    webhookUrl.searchParams.set(
      AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER,
      this.connectedAccountId,
    );
    webhookUrl.searchParams.set(AIRCALL_WEBHOOK_SETUP_QUERY_PARAMETER, setupId);

    return webhookUrl.toString();
  }

  // Matched by connection, not by whole address, so a webhook made before the server moved is found
  private async listConnectionWebhooksOrThrow(setupId: string): Promise<{
    currentWebhooks: AircallWebhook[];
    previousWebhooks: AircallWebhook[];
  }> {
    const aircallApiService = await this.getAircallApiServiceOrThrow();
    const webhooks = await aircallApiService.listWebhooksOldestFirstOrThrow();
    const connectionWebhooks = webhooks.filter(({ url }) =>
      hasQueryParameter({
        url,
        name: AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER,
        value: this.connectedAccountId,
      }),
    );
    const isCurrent = ({ url }: Pick<AircallWebhook, 'url'>) =>
      hasQueryParameter({
        url,
        name: AIRCALL_WEBHOOK_SETUP_QUERY_PARAMETER,
        value: setupId,
      });

    return {
      currentWebhooks: connectionWebhooks.filter(isCurrent),
      previousWebhooks: connectionWebhooks.filter(
        (webhook) => !isCurrent(webhook),
      ),
    };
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
