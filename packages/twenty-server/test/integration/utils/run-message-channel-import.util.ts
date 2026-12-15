import { MessageChannelSyncStage } from 'twenty-shared/types';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MessagingMessagesImportJob } from 'src/modules/messaging/message-import-manager/jobs/messaging-messages-import.job';

import { enqueueJobAndDrain } from 'test/integration/utils/enqueue-job-and-drain.util';
import { scheduleChannelStage } from 'test/integration/utils/schedule-channel-stage.util';

export const runMessageChannelImport = async (
  messageChannelId: string,
): Promise<void> => {
  const workspaceId = await scheduleChannelStage(
    MessageChannelEntity,
    messageChannelId,
    MessageChannelSyncStage.MESSAGES_IMPORT_SCHEDULED,
  );

  await enqueueJobAndDrain({
    queue: MessageQueue.messagingQueue,
    jobName: MessagingMessagesImportJob.name,
    data: { workspaceId, messageChannelId },
    scope: {
      workspaceId,
      isWorkspaceJob: true,
    },
  });
};
