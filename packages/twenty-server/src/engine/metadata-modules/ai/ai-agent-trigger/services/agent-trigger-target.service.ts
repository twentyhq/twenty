import { Injectable, Logger } from '@nestjs/common';

import chunk from 'lodash.chunk';
import { isDefined } from 'twenty-shared/utils';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { type TriggerTargetService } from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type AgentTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { AGENT_TRIGGER_RUN_LIMITS } from 'src/engine/metadata-modules/ai/ai-agent-trigger/constants/agent-trigger-run-limits.constant';
import { RunAgentTriggerJob } from 'src/engine/metadata-modules/ai/ai-agent-trigger/jobs/run-agent-trigger.job';
import { AgentTriggerThrottlerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-throttler.service';
import { type RunAgentTriggerJobData } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/run-agent-trigger-job-data.type';
import { findDispatchableTriggers } from 'src/engine/core-modules/trigger/utils/find-dispatchable-triggers.util';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { isDatabaseEventCausedByAgent } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/is-database-event-caused-by-agent.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type AgentTriggerTargetServiceContract =
  TriggerTargetService<AgentTriggerTarget>;

@Injectable()
export class AgentTriggerTargetService implements AgentTriggerTargetServiceContract {
  readonly type = 'AGENT';

  readonly canListenToOtherApplications = false;

  private readonly logger = new Logger(AgentTriggerTargetService.name);

  constructor(
    @InjectMessageQueue(MessageQueue.aiQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly agentTriggerThrottlerService: AgentTriggerThrottlerService,
  ) {}

  getActingAgentId: AgentTriggerTargetServiceContract['getActingAgentId'] = (
    target,
  ) => target.agentId;

  findTriggers: AgentTriggerTargetServiceContract['findTriggers'] = async (
    workspaceId,
  ) => {
    const { flatTriggerMaps, flatAgentMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatTriggerMaps',
        'flatAgentMaps',
      ]);

    return findDispatchableTriggers({
      flatTriggerMaps,
      findTarget: ({ agentId }) => {
        const flatAgent = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: agentId ?? undefined,
          flatEntityMaps: flatAgentMaps,
        });

        if (!isDefined(flatAgent)) {
          return undefined;
        }

        const { id, isActive, deletedAt } = resolveEffectiveAgent(flatAgent);

        return isActive && !isDefined(deletedAt)
          ? { type: 'AGENT' as const, agentId: id }
          : undefined;
      },
    });
  };

  // Masking can drop the actor fields, so the agent's own writes are skipped before permissions apply
  prepareRecordEventBatch: AgentTriggerTargetServiceContract['prepareRecordEventBatch'] =
      async ({ workspaceEventBatch }) =>
      ({ trigger }) =>
        workspaceEventBatch.events.filter(
          (event) =>
            !isDatabaseEventCausedByAgent({
              event,
              eventName: workspaceEventBatch.name,
              agentId: trigger.target.agentId,
            }),
        );

  enqueueRecordEventRuns: AgentTriggerTargetServiceContract['enqueueRecordEventRuns'] =
    async ({ workspaceEventBatch, matches }) => {
      const {
        workspaceId,
        name: eventName,
        objectMetadata,
      } = workspaceEventBatch;
      const { roleIdsByTarget } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'roleIdsByTarget',
        ]);

      for (const { trigger, application, events } of matches) {
        const { agentId } = trigger.target;
        const eventGroups = trigger.settings.batchMode
          ? chunk(events, AGENT_TRIGGER_RUN_LIMITS.MAX_EVENTS_PER_BATCHED_RUN)
          : events.map((event) => [event]);

        const grantedRunCount = await this.consumeAvailableRuns({
          workspaceId,
          trigger,
          requestedRunCount: eventGroups.length,
        });

        if (grantedRunCount === 0) {
          continue;
        }

        await this.messageQueueService.bulkAdd<RunAgentTriggerJobData>(
          RunAgentTriggerJob.name,
          eventGroups.slice(0, grantedRunCount).map((eventGroup) => ({
            data: {
              workspaceId,
              agentId,
              triggerId: trigger.universalIdentifier,
              dispatchedRoleId: roleIdsByTarget.agentId[agentId]?.[0],
              payload: {
                type: 'DATABASE_EVENT',
                eventName,
                objectNameSingular: objectMetadata.nameSingular,
                events: eventGroup,
              },
            },
            workspaceId,
            applicationUniversalIdentifier: application.universalIdentifier,
          })),
        );
      }
    };

  enqueueCronRun: AgentTriggerTargetServiceContract['enqueueCronRun'] = async ({
    trigger,
    application,
    workspaceId,
    firedAt,
  }) => {
    const grantedRunCount = await this.consumeAvailableRuns({
      workspaceId,
      trigger,
      requestedRunCount: 1,
    });

    if (grantedRunCount === 0) {
      return;
    }

    await this.messageQueueService.add<RunAgentTriggerJobData>(
      RunAgentTriggerJob.name,
      {
        workspaceId,
        agentId: trigger.target.agentId,
        triggerId: trigger.universalIdentifier,
        payload: { type: 'CRON', firedAt: firedAt.toISOString() },
      },
      {
        workspaceId,
        applicationUniversalIdentifier: application.universalIdentifier,
      },
    );
  };

  enqueueAppEventRun: AgentTriggerTargetServiceContract['enqueueAppEventRun'] =
    async ({ workspaceId, trigger, application, occurrence, runId }) => {
      const { agentId } = trigger.target;
      const grantedRunCount = await this.consumeAvailableRuns({
        workspaceId,
        trigger,
        requestedRunCount: 1,
      });

      if (grantedRunCount === 0) {
        return false;
      }

      try {
        await this.messageQueueService.add<RunAgentTriggerJobData>(
          RunAgentTriggerJob.name,
          {
            workspaceId,
            agentId,
            triggerId: trigger.universalIdentifier,
            payload: { type: 'APP_EVENT', occurrence },
          },
          {
            id: runId,
            doNotCheckDuplicatesBasedOnPrefix: true,
            workspaceId,
            applicationUniversalIdentifier: application.universalIdentifier,
          },
        );

        return true;
      } catch (error) {
        await this.agentTriggerThrottlerService.refundRuns({
          workspaceId,
          agentId,
          runCount: grantedRunCount,
        });

        throw error;
      }
    };

  private async consumeAvailableRuns({
    workspaceId,
    trigger: {
      universalIdentifier,
      target: { agentId },
    },
    requestedRunCount,
  }: {
    workspaceId: string;
    trigger: Pick<
      DispatchableTrigger<AgentTriggerTarget>,
      'universalIdentifier' | 'target'
    >;
    requestedRunCount: number;
  }): Promise<number> {
    const grantedRunCount =
      await this.agentTriggerThrottlerService.consumeAvailableRuns({
        workspaceId,
        agentId,
        requestedRunCount,
      });

    if (grantedRunCount < requestedRunCount) {
      this.logger.warn(
        `Run limit reached for agent ${agentId} in workspace ${workspaceId}: skipping ${requestedRunCount - grantedRunCount} run(s) of trigger ${universalIdentifier}`,
      );
    }

    return grantedRunCount;
  }
}
