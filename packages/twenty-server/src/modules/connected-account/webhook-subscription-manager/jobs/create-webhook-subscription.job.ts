import { type WebhookSubscriptionChannelType } from 'twenty-shared/types';

import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { WebhookSubscriptionService } from 'src/modules/connected-account/webhook-subscription-manager/services/webhook-subscription.service';

export type CreateWebhookSubscriptionJobData = {
  channelType: WebhookSubscriptionChannelType;
  channelId: string;
  workspaceId: string;
};

@Processor(MessageQueue.webhookQueue)
export class CreateWebhookSubscriptionJob {
  constructor(
    private readonly webhookSubscriptionService: WebhookSubscriptionService,
  ) {}

  @Process(CreateWebhookSubscriptionJob.name)
  async handle(data: CreateWebhookSubscriptionJobData): Promise<void> {
    await this.webhookSubscriptionService.createSubscription(data);
  }
}
