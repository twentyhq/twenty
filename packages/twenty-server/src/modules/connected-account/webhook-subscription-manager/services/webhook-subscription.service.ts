import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import {
  WebhookSubscriptionChannelType,
  WebhookSubscriptionStatus,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import {
  ConnectedAccountRefreshAccessTokenException,
  ConnectedAccountRefreshAccessTokenExceptionCode,
} from 'src/engine/metadata-modules/connected-account/exceptions/connected-account-refresh-tokens.exception';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import {
  WebhookSubscriptionDriverException,
  WebhookSubscriptionDriverExceptionCode,
} from 'src/modules/connected-account/webhook-subscription-manager/drivers/exceptions/webhook-subscription-driver.exception';
import { WebhookSubscriptionDriverFactory } from 'src/modules/connected-account/webhook-subscription-manager/services/webhook-subscription-driver-factory.service';
import { WebhookSubscriptionExceptionHandlerService } from 'src/modules/connected-account/webhook-subscription-manager/services/webhook-subscription-exception-handler.service';
import { WebhookSubscriptionStatusService } from 'src/modules/connected-account/webhook-subscription-manager/services/webhook-subscription-status.service';
import { WorkspaceActivationService } from 'src/modules/connected-account/webhook-subscription-manager/services/workspace-activation.service';
import { type WebhookSubscriptionChannelReference } from 'src/modules/connected-account/webhook-subscription-manager/types/webhook-subscription-channel-reference.type';
import {
  type WebhookSubscribableChannel,
  type WebhookSubscriptionContext,
  type WebhookSubscriptionResult,
} from 'src/modules/connected-account/webhook-subscription-manager/types/webhook-subscription-driver.type';

@Injectable()
export class WebhookSubscriptionService {
  constructor(
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
    @InjectRepository(CalendarChannelEntity)
    private readonly calendarChannelRepository: Repository<CalendarChannelEntity>,
    private readonly workspaceActivationService: WorkspaceActivationService,
    private readonly webhookSubscriptionDriverFactory: WebhookSubscriptionDriverFactory,
    private readonly metricsService: MetricsService,
    private readonly webhookSubscriptionStatusService: WebhookSubscriptionStatusService,
    private readonly webhookSubscriptionExceptionHandlerService: WebhookSubscriptionExceptionHandlerService,
  ) {}

  async createSubscription(
    channelReference: WebhookSubscriptionChannelReference,
  ): Promise<void> {
    const { channelType, workspaceId } = channelReference;

    const isWorkspaceServiceable =
      await this.workspaceActivationService.isWorkspaceServiceable(workspaceId);

    if (!isWorkspaceServiceable) {
      return;
    }

    const channel = await this.findChannel(channelReference, [
      'connectedAccount',
    ]);

    if (!isDefined(channel?.connectedAccount)) {
      return;
    }

    const { connectedAccount } = channel;

    if (
      !this.webhookSubscriptionDriverFactory.isProviderSupported(
        connectedAccount.provider,
      )
    ) {
      return;
    }

    if (
      channel.webhookSubscriptionStatus === WebhookSubscriptionStatus.ACTIVE
    ) {
      return;
    }

    const driver = this.webhookSubscriptionDriverFactory.getDriver(
      connectedAccount.provider,
    );

    // Keep any existing watch live until the replacement is created, then stop it.
    const previousSubscription = isDefined(
      channel.webhookSubscriptionExternalId,
    )
      ? this.toContext(channelType, channel)
      : null;

    const clientState =
      await this.webhookSubscriptionStatusService.claimSubscriptionCreation(
        channelType,
        channel.id,
        workspaceId,
      );

    if (!isDefined(clientState)) {
      return;
    }

    let result: WebhookSubscriptionResult;

    try {
      result = await driver.createSubscription(
        channel.connectedAccountId,
        channelType,
        clientState,
      );
    } catch (error) {
      await this.webhookSubscriptionStatusService.resetPendingSubscription(
        channelType,
        channel.id,
      );

      this.metricsService.incrementCounterBy({
        key: MetricsKeys.ConnectedAccountWebhookSubscriptionCreationFailed,
        amount: 1,
        attributes: this.buildMetricAttributes(
          channelType,
          connectedAccount.provider,
        ),
      });

      await this.webhookSubscriptionExceptionHandlerService.handleDriverException(
        error,
        'CREATE',
        channelType,
        channel,
        workspaceId,
      );

      return;
    }

    const hasSettledClaim =
      await this.webhookSubscriptionStatusService.settleClaimedSubscription(
        channelType,
        channel.id,
        workspaceId,
        clientState,
        result,
      );

    if (!hasSettledClaim) {
      await driver
        .deleteSubscription({
          connectedAccountId: channel.connectedAccountId,
          channelType,
          externalSubscriptionId: result.externalSubscriptionId,
          externalResourceId: result.externalResourceId,
          clientState,
        })
        .catch(() => undefined);

      return;
    }

    this.metricsService.incrementCounterBy({
      key: MetricsKeys.ConnectedAccountWebhookSubscriptionCreated,
      amount: 1,
      attributes: this.buildMetricAttributes(
        channelType,
        connectedAccount.provider,
      ),
    });

    if (isDefined(previousSubscription)) {
      await driver
        .deleteSubscription(previousSubscription)
        .catch(() => undefined);
    }
  }

  async recreateSubscription({
    removedSubscriptionId,
    ...channelReference
  }: WebhookSubscriptionChannelReference & {
    removedSubscriptionId: string | null;
  }): Promise<void> {
    const cleared =
      await this.webhookSubscriptionStatusService.clearRemovedSubscription(
        channelReference.channelType,
        channelReference.channelId,
        channelReference.workspaceId,
        removedSubscriptionId,
      );

    if (!cleared) {
      return;
    }

    await this.createSubscription(channelReference);
  }

  async renewSubscription(
    channelReference: WebhookSubscriptionChannelReference,
  ): Promise<void> {
    const { channelType, workspaceId } = channelReference;

    const isWorkspaceServiceable =
      await this.workspaceActivationService.isWorkspaceServiceable(workspaceId);

    if (!isWorkspaceServiceable) {
      return;
    }

    const channel = await this.findChannel(channelReference, [
      'connectedAccount',
    ]);

    if (!isDefined(channel)) {
      return;
    }

    if (
      channel.webhookSubscriptionStatus !== WebhookSubscriptionStatus.ACTIVE
    ) {
      await this.createSubscription(channelReference);

      return;
    }

    const { connectedAccount } = channel;

    if (!isDefined(connectedAccount)) {
      return;
    }

    if (
      !this.webhookSubscriptionDriverFactory.isProviderSupported(
        connectedAccount.provider,
      )
    ) {
      return;
    }

    const driver = this.webhookSubscriptionDriverFactory.getDriver(
      connectedAccount.provider,
    );

    try {
      const result = await driver.renewSubscription(
        this.toContext(channelType, channel),
      );

      await this.webhookSubscriptionStatusService.markAsActive(
        channelType,
        channel.id,
        result,
      );

      this.metricsService.incrementCounterBy({
        key: MetricsKeys.ConnectedAccountWebhookSubscriptionRenewed,
        amount: 1,
        attributes: this.buildMetricAttributes(
          channelType,
          connectedAccount.provider,
        ),
      });
    } catch (error) {
      this.metricsService.incrementCounterBy({
        key: MetricsKeys.ConnectedAccountWebhookSubscriptionRenewalFailed,
        amount: 1,
        attributes: this.buildMetricAttributes(
          channelType,
          connectedAccount.provider,
        ),
      });

      const recoveryAction =
        await this.webhookSubscriptionExceptionHandlerService.handleDriverException(
          error,
          'RENEW',
          channelType,
          channel,
          channel.workspaceId,
        );

      if (recoveryAction === 'RECREATE') {
        await this.createSubscription(channelReference);
      }
    }
  }

  async deleteSubscription(
    channelReference: WebhookSubscriptionChannelReference,
  ): Promise<void> {
    const { channelType } = channelReference;

    const channel = await this.findChannel(channelReference);

    if (!isDefined(channel)) {
      return;
    }

    if (
      channel.webhookSubscriptionStatus !== WebhookSubscriptionStatus.ACTIVE
    ) {
      return;
    }

    const connectedAccount = await this.connectedAccountRepository.findOne({
      where: {
        id: channel.connectedAccountId,
        workspaceId: channel.workspaceId,
      },
    });

    if (!isDefined(connectedAccount)) {
      return;
    }

    if (
      !this.webhookSubscriptionDriverFactory.isProviderSupported(
        connectedAccount.provider,
      )
    ) {
      return;
    }

    const driver = this.webhookSubscriptionDriverFactory.getDriver(
      connectedAccount.provider,
    );

    try {
      await driver.deleteSubscription(this.toContext(channelType, channel));

      await this.webhookSubscriptionStatusService.markAsExpired(
        channelType,
        channelReference.channelId,
      );

      this.metricsService.incrementCounterBy({
        key: MetricsKeys.ConnectedAccountWebhookSubscriptionDeleted,
        amount: 1,
        attributes: this.buildMetricAttributes(
          channelType,
          connectedAccount.provider,
        ),
      });
    } catch (error) {
      if (
        error instanceof WebhookSubscriptionDriverException &&
        error.code === WebhookSubscriptionDriverExceptionCode.NOT_FOUND
      ) {
        return;
      }

      if (error instanceof ConnectedAccountRefreshAccessTokenException) {
        switch (error.code) {
          case ConnectedAccountRefreshAccessTokenExceptionCode.INVALID_REFRESH_TOKEN:
          case ConnectedAccountRefreshAccessTokenExceptionCode.REFRESH_TOKEN_NOT_FOUND:
            await this.webhookSubscriptionStatusService.markAsExpired(
              channelType,
              channelReference.channelId,
            );

            return;
        }
      }

      this.metricsService.incrementCounterBy({
        key: MetricsKeys.ConnectedAccountWebhookSubscriptionDeletionFailed,
        amount: 1,
        attributes: this.buildMetricAttributes(
          channelType,
          connectedAccount.provider,
        ),
      });

      throw error;
    }
  }

  async revokeSubscription(
    channelReference: WebhookSubscriptionChannelReference,
  ): Promise<void> {
    const isWorkspaceServiceable =
      await this.workspaceActivationService.isWorkspaceServiceable(
        channelReference.workspaceId,
      );

    if (isWorkspaceServiceable) {
      return;
    }

    await this.deleteSubscription(channelReference);
  }

  private findChannel(
    {
      channelType,
      channelId,
      workspaceId,
    }: WebhookSubscriptionChannelReference,
    relations: string[] = [],
  ): Promise<WebhookSubscribableChannel | null> {
    const findOptions = { where: { id: channelId, workspaceId }, relations };

    return channelType === WebhookSubscriptionChannelType.CALENDAR
      ? this.calendarChannelRepository.findOne(findOptions)
      : this.messageChannelRepository.findOne(findOptions);
  }

  private buildMetricAttributes(
    channelType: WebhookSubscriptionChannelType,
    provider: string,
  ) {
    return {
      channel_type: channelType,
      provider,
    };
  }

  private toContext(
    channelType: WebhookSubscriptionChannelType,
    channel: WebhookSubscribableChannel,
  ): WebhookSubscriptionContext {
    return {
      connectedAccountId: channel.connectedAccountId,
      channelType,
      externalSubscriptionId: channel.webhookSubscriptionExternalId,
      externalResourceId:
        'webhookSubscriptionExternalResourceId' in channel
          ? channel.webhookSubscriptionExternalResourceId
          : null,
      clientState: channel.webhookSubscriptionClientState ?? '',
    };
  }
}
