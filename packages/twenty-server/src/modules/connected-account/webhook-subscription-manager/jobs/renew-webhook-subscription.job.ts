import { type WebhookSubscriptionChannelType } from 'twenty-shared/types';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { WebhookSubscriptionService } from 'src/modules/connected-account/webhook-subscription-manager/services/webhook-subscription.service';

export type RenewWebhookSubscriptionJobData = {
  channelType: WebhookSubscriptionChannelType;
  channelId: string;
  workspaceId: string;
};

@Processor(MessageQueue.webhookQueue)
export class RenewWebhookSubscriptionJob {
  constructor(
    private readonly webhookSubscriptionService: WebhookSubscriptionService,
  ) {}

  @Process(RenewWebhookSubscriptionJob.name)
  async handle(data: RenewWebhookSubscriptionJobData): Promise<void> {
    await this.webhookSubscriptionService.renewSubscription(data);
  }
}
