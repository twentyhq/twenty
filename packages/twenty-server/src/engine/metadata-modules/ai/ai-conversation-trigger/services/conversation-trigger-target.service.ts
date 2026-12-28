import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { type TriggerTargetService } from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import { type ConversationTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { RunConversationTriggerJob } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/jobs/run-conversation-trigger.job';
import { type RunConversationTriggerJobData } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/types/run-conversation-trigger-job-data.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type ConversationTriggerTargetServiceContract =
  TriggerTargetService<ConversationTriggerTarget>;

@Injectable()
export class ConversationTriggerTargetService implements ConversationTriggerTargetServiceContract {
  readonly type = 'CONVERSATION';

  constructor(
    @InjectMessageQueue(MessageQueue.aiQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  findTriggers: ConversationTriggerTargetServiceContract['findTriggers'] =
    async (workspaceId) => {
      const { flatTriggerMaps } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatTriggerMaps',
        ]);

      return Object.values(flatTriggerMaps.byUniversalIdentifier)
        .filter(isDefined)
        .map((flatTrigger) =>
          isDefined(flatTrigger.inboxThreadId)
            ? fromFlatTriggerToDispatchableTrigger<ConversationTriggerTarget>({
                flatTrigger,
                target: {
                  type: 'CONVERSATION',
                  inboxThreadId: flatTrigger.inboxThreadId,
                },
              })
            : undefined,
        )
        .filter(isDefined);
    };

  findWorkspaceIdsHavingCronTriggersOutsideTriggerRows: ConversationTriggerTargetServiceContract['findWorkspaceIdsHavingCronTriggersOutsideTriggerRows'] =
    async () => [];

  getCronSpreadIdentifier: ConversationTriggerTargetServiceContract['getCronSpreadIdentifier'] =
    ({ universalIdentifier }) => universalIdentifier;

  resolveCronDeduplicationKey: ConversationTriggerTargetServiceContract['resolveCronDeduplicationKey'] =
    async ({ workspaceId, trigger }) =>
      `conversation-cron:${workspaceId}:${trigger.universalIdentifier}`;

  enqueueCronRun: ConversationTriggerTargetServiceContract['enqueueCronRun'] =
    async ({ trigger, workspaceId, firedAt }) =>
      this.enqueueRun({
        workspaceId,
        triggerUniversalIdentifier: trigger.universalIdentifier,
        occurredAt: firedAt.toISOString(),
      });

  enqueueOnceRun: ConversationTriggerTargetServiceContract['enqueueOnceRun'] =
    async ({ trigger, workspaceId }) =>
      this.enqueueRun({
        workspaceId,
        triggerUniversalIdentifier: trigger.universalIdentifier,
        occurredAt: trigger.settings.at,
      });

  // A conversation only follows schedules, which validation enforces
  enqueueRecordEventRuns: ConversationTriggerTargetServiceContract['enqueueRecordEventRuns'] =
    async () => {};

  isListeningToAppEventEmitter: ConversationTriggerTargetServiceContract['isListeningToAppEventEmitter'] =
    () => false;

  enqueueAppEventRuns: ConversationTriggerTargetServiceContract['enqueueAppEventRuns'] =
    async () => {};

  private async enqueueRun(data: RunConversationTriggerJobData): Promise<void> {
    await this.messageQueueService.add<RunConversationTriggerJobData>(
      RunConversationTriggerJob.name,
      data,
      {
        id: `conversation-trigger.${data.triggerUniversalIdentifier}.${Date.parse(data.occurredAt)}`,
        workspaceId: data.workspaceId,
        isWorkspaceJob: true,
      },
    );
  }
}
