import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
import { Injectable } from '@nestjs/common';

import { type ConversationTriggerTargetSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { type TriggerTargetService } from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import { type ConversationTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { CONVERSATION_TRIGGER_RUN_LIMITS } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/constants/conversation-trigger-run-limits.constant';
import { isDatabaseEventCausedByAssistantOfMember } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/utils/is-database-event-caused-by-assistant-of-member.util';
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
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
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
          isDefined(flatTrigger.inboxThreadId) &&
          isDefined(flatTrigger.createdByUserWorkspaceId)
            ? fromFlatTriggerToDispatchableTrigger<ConversationTriggerTarget>({
                flatTrigger,
                target: {
                  type: 'CONVERSATION',
                  inboxThreadId: flatTrigger.inboxThreadId,
                  userWorkspaceId: flatTrigger.createdByUserWorkspaceId,
                  memberApplicationId: (
                    flatTrigger.targetSettings as ConversationTriggerTargetSettings
                  ).applicationId,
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

  findActingMemberAuthContext: ConversationTriggerTargetServiceContract['findActingMemberAuthContext'] =
    async ({
      workspaceId,
      target: { userWorkspaceId, memberApplicationId },
    }) => {
      try {
        return await this.userWorkspaceAuthContextService.resolve({
          workspaceId,
          userWorkspaceId,
          applicationId: memberApplicationId,
        });
      } catch (error) {
        if (error instanceof AuthException) {
          return null;
        }

        throw error;
      }
    };

  // Masking can drop the actor fields, so the assistant's own writes are skipped before permissions apply
  prepareRecordEventBatch: ConversationTriggerTargetServiceContract['prepareRecordEventBatch'] =
    async ({
      workspaceEventBatch: { workspaceId, name: eventName, events },
    }) => {
      const { flatWorkspaceMemberMaps } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatWorkspaceMemberMaps',
        ]);
      const workspaceMemberIdByUserWorkspaceId = new Map(
        Object.entries(flatWorkspaceMemberMaps.userWorkspaceIdByUserId).map(
          ([userId, userWorkspaceId]) => [
            userWorkspaceId,
            flatWorkspaceMemberMaps.idByUserId[userId],
          ],
        ),
      );

      return ({ trigger }) => {
        const workspaceMemberId = workspaceMemberIdByUserWorkspaceId.get(
          trigger.target.userWorkspaceId,
        );

        return isDefined(workspaceMemberId)
          ? events.filter(
              (event) =>
                !isDatabaseEventCausedByAssistantOfMember({
                  event,
                  eventName,
                  workspaceMemberId,
                }),
            )
          : [];
      };
    };

  // One message for the whole batch, so an import does not flood the conversation
  enqueueRecordEventRuns: ConversationTriggerTargetServiceContract['enqueueRecordEventRuns'] =
    async ({ workspaceEventBatch, matches, dispatchId = v4() }) => {
      const { workspaceId, name, objectMetadata } = workspaceEventBatch;
      const occurredAt = new Date().toISOString();

      for (const { trigger, events } of matches) {
        await this.enqueueRun({
          workspaceId,
          triggerUniversalIdentifier: trigger.universalIdentifier,
          occurredAt,
          occurrenceId: dispatchId,
          recordEventPayload: {
            type: 'DATABASE_EVENT',
            eventName: name,
            objectNameSingular: objectMetadata.nameSingular,
            events: events.slice(
              0,
              CONVERSATION_TRIGGER_RUN_LIMITS.MAX_EVENTS_PER_MESSAGE,
            ),
            matchedEventCount: events.length,
          },
        });
      }
    };

  isListeningToAppEventEmitter: ConversationTriggerTargetServiceContract['isListeningToAppEventEmitter'] =
    () => false;

  enqueueAppEventRuns: ConversationTriggerTargetServiceContract['enqueueAppEventRuns'] =
    async () => {};

  private async enqueueRun(data: RunConversationTriggerJobData): Promise<void> {
    await this.messageQueueService.add<RunConversationTriggerJobData>(
      RunConversationTriggerJob.name,
      data,
      {
        id: `conversation-trigger.${data.triggerUniversalIdentifier}.${data.occurrenceId ?? Date.parse(data.occurredAt)}`,
        doNotCheckDuplicatesBasedOnPrefix: isDefined(data.occurrenceId),
        workspaceId: data.workspaceId,
        isWorkspaceJob: true,
      },
    );
  }
}
