import { Injectable } from '@nestjs/common';

import { type ObjectRecordUpdateEvent } from 'twenty-shared/database-events';
import { FeatureFlagKey } from 'twenty-shared/types';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { SEND_INBOX_WEB_PUSH_NOTIFICATIONS_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/send-inbox-web-push-notifications-job-name.constant';
import { type SendInboxWebPushNotificationsJobData } from 'src/engine/metadata-modules/ai/ai-chat/jobs/send-inbox-web-push-notifications-job.types';
import { buildInboxWebPushEvents } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-web-push-events.util';
import { getInboxWebPushDeduplicationId } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-inbox-web-push-deduplication-id.util';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

@Injectable()
export class InboxWebPushNotificationListener {
  constructor(
    @InjectMessageQueue(MessageQueue.webPushQueue)
    private readonly webPushQueueService: MessageQueueService,
    private readonly featureFlagService: FeatureFlagService,
  ) {}

  @OnDatabaseBatchEvent('inboxThread', DatabaseEventAction.UPDATED)
  async handleUpdatedThreads(
    payload: WorkspaceEventBatch<
      ObjectRecordUpdateEvent<InboxThreadWorkspaceEntity>
    >,
  ): Promise<void> {
    const pushEvents = payload.events.flatMap((threadUpdateEvent) =>
      buildInboxWebPushEvents(threadUpdateEvent).map((event) => ({
        threadId: threadUpdateEvent.properties.after.id,
        event,
      })),
    );

    if (
      pushEvents.length === 0 ||
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        payload.workspaceId,
      ))
    ) {
      return;
    }

    for (const { threadId, event } of pushEvents) {
      await this.webPushQueueService.add<SendInboxWebPushNotificationsJobData>(
        SEND_INBOX_WEB_PUSH_NOTIFICATIONS_JOB_NAME,
        { workspaceId: payload.workspaceId, threadId, event },
        {
          deduplication: {
            id: getInboxWebPushDeduplicationId({ threadId, event }),
          },
          workspaceId: payload.workspaceId,
          isWorkspaceJob: true,
        },
      );
    }
  }
}
