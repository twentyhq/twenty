import { Injectable } from '@nestjs/common';

import { WebhookSubscriptionChannelType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { OnCustomBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-custom-batch-event.decorator';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { CALENDAR_CHANNEL_DELETED_EVENT } from 'src/engine/metadata-modules/calendar-channel/constants/calendar-channel-deleted.constant';
import { type CalendarChannelDeletedEvent } from 'src/engine/metadata-modules/calendar-channel/types/calendar-channel-deleted.type';
import { MESSAGE_CHANNEL_DELETED_EVENT } from 'src/engine/metadata-modules/message-channel/constants/message-channel-deleted.constant';
import { type MessageChannelDeletedEvent } from 'src/engine/metadata-modules/message-channel/types/message-channel-deleted.type';
import { CustomWorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/custom-workspace-batch-event.type';
import { WebhookSubscriptionService } from 'src/modules/connected-account/webhook-subscription-manager/services/webhook-subscription.service';

@Injectable()
export class WebhookSubscriptionChannelDeletedListener {
  constructor(
    private readonly webhookSubscriptionService: WebhookSubscriptionService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  @OnCustomBatchEvent(MESSAGE_CHANNEL_DELETED_EVENT)
  async handleMessageChannelDeleted(
    batchEvent: CustomWorkspaceEventBatch<MessageChannelDeletedEvent>,
  ): Promise<void> {
    const { workspaceId } = batchEvent;

    if (!isDefined(workspaceId)) {
      return;
    }

    for (const event of batchEvent.events) {
      await this.webhookSubscriptionService
        .deleteSubscription({
          channelType: WebhookSubscriptionChannelType.MESSAGING,
          channelId: event.messageChannelId,
          workspaceId,
        })
        .catch((error) =>
          this.exceptionHandlerService.captureExceptions([error], {
            workspace: { id: workspaceId },
          }),
        );
    }
  }

  @OnCustomBatchEvent(CALENDAR_CHANNEL_DELETED_EVENT)
  async handleCalendarChannelDeleted(
    batchEvent: CustomWorkspaceEventBatch<CalendarChannelDeletedEvent>,
  ): Promise<void> {
    const { workspaceId } = batchEvent;

    if (!isDefined(workspaceId)) {
      return;
    }

    for (const event of batchEvent.events) {
      await this.webhookSubscriptionService
        .deleteSubscription({
          channelType: WebhookSubscriptionChannelType.CALENDAR,
          channelId: event.calendarChannelId,
          workspaceId,
        })
        .catch((error) =>
          this.exceptionHandlerService.captureExceptions([error], {
            workspace: { id: workspaceId },
          }),
        );
    }
  }
}
