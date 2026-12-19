import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { WebhookSubscriptionService } from 'src/modules/connected-account/webhook-subscription-manager/services/webhook-subscription.service';
import { type WebhookSubscriptionChannelReference } from 'src/modules/connected-account/webhook-subscription-manager/types/webhook-subscription-channel-reference.type';

@Processor(MessageQueue.webhookQueue)
export class RevokeWebhookSubscriptionJob {
  constructor(
    private readonly webhookSubscriptionService: WebhookSubscriptionService,
  ) {}

  @Process(RevokeWebhookSubscriptionJob.name)
  async handle(data: WebhookSubscriptionChannelReference): Promise<void> {
    await this.webhookSubscriptionService.revokeSubscription(data);
  }
}
