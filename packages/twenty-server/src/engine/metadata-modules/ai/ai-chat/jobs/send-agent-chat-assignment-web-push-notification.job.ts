import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { SEND_AGENT_CHAT_ASSIGNMENT_WEB_PUSH_NOTIFICATION_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/send-agent-chat-assignment-web-push-notification-job-name.constant';
import { type SendAgentChatAssignmentWebPushNotificationJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/send-agent-chat-assignment-web-push-notification-job.types';
import { AgentChatWebPushNotificationService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-web-push-notification.service';

@Processor(MessageQueue.webPushQueue)
export class SendAgentChatAssignmentWebPushNotificationJob {
  constructor(
    private readonly agentChatWebPushNotificationService: AgentChatWebPushNotificationService,
  ) {}

  @Process(SEND_AGENT_CHAT_ASSIGNMENT_WEB_PUSH_NOTIFICATION_JOB_NAME)
  async handle(
    data: SendAgentChatAssignmentWebPushNotificationJobData,
  ): Promise<void> {
    await this.agentChatWebPushNotificationService.sendAssignmentWebPushNotification(
      data,
    );
  }
}
