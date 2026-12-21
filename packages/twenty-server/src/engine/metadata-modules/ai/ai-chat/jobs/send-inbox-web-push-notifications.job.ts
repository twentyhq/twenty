import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { SEND_INBOX_WEB_PUSH_NOTIFICATIONS_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/send-inbox-web-push-notifications-job-name.constant';
import { type SendInboxWebPushNotificationsJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/send-inbox-web-push-notifications-job.types';
import { InboxWebPushNotificationService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-web-push-notification.service';

@Processor(MessageQueue.webPushQueue)
export class SendInboxWebPushNotificationsJob {
  constructor(
    private readonly inboxWebPushNotificationService: InboxWebPushNotificationService,
  ) {}

  @Process(SEND_INBOX_WEB_PUSH_NOTIFICATIONS_JOB_NAME)
  async handle(data: SendInboxWebPushNotificationsJobData): Promise<void> {
    await this.inboxWebPushNotificationService.sendWebPushNotifications(data);
  }
}
