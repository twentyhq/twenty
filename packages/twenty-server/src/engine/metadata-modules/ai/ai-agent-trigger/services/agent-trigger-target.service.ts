import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import chunk from 'lodash.chunk';
import { DataSource } from 'typeorm';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { type TriggerTargetService } from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import { type AgentTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { AGENT_TRIGGER_RUN_LIMITS } from 'src/engine/metadata-modules/ai/ai-agent-trigger/constants/agent-trigger-run-limits.constant';
import { RunAgentTriggerJob } from 'src/engine/metadata-modules/ai/ai-agent-trigger/jobs/run-agent-trigger.job';
import { AgentTriggerThrottlerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-throttler.service';
import { type RunAgentTriggerJobData } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/run-agent-trigger-job-data.type';
import { collectAgentTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/collect-agent-triggers.util';
import { getAgentTriggerCronSpreadIdentifier } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/get-agent-trigger-cron-spread-identifier.util';
import { findDispatchableAgentTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/find-dispatchable-agent-triggers.util';
import { isDatabaseEventCausedByAgent } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/is-database-event-caused-by-agent.util';
import { runOncePerAppEventOccurrence } from 'src/engine/metadata-modules/event-metadata/utils/run-once-per-app-event-occurrence.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type AgentTriggerTargetServiceContract =
  TriggerTargetService<AgentTriggerTarget>;

@Injectable()
export class AgentTriggerTargetService implements AgentTriggerTargetServiceContract {
  readonly type = 'AGENT';

  private readonly logger = new Logger(AgentTriggerTargetService.name);

  constructor(
    @InjectMessageQueue(MessageQueue.aiQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly agentTriggerThrottlerService: AgentTriggerThrottlerService,
    @InjectCacheStorage(CacheStorageNamespace.EngineWorkspace)
    private readonly cacheStorage: CacheStorageService,
    private readonly triggerRowsReadinessService: TriggerRowsReadinessService,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  getActingAgentId: AgentTriggerTargetServiceContract['getActingAgentId'] = (
    target,
  ) => target.agentId;

  findTriggers: AgentTriggerTargetServiceContract['findTriggers'] = async (
    workspaceId,
  ) => {
    // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
    if (
      !(await this.triggerRowsReadinessService.areTriggerRowsReady('AGENT'))
    ) {
      const { flatAgentMaps } = await this.workspaceCacheService.getOrRecompute(
        workspaceId,
        ['flatAgentMaps'],
      );

      return collectAgentTriggers(flatAgentMaps);
    }

    const { flatTriggerMaps, flatAgentMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatTriggerMaps',
        'flatAgentMaps',
      ]);

    return findDispatchableAgentTriggers({ flatTriggerMaps, flatAgentMaps });
  };

  // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
  findWorkspaceIdsHavingCronTriggersOutsideTriggerRows: AgentTriggerTargetServiceContract['findWorkspaceIdsHavingCronTriggersOutsideTriggerRows'] =
    async () => {
      if (await this.triggerRowsReadinessService.areTriggerRowsReady('AGENT')) {
        return [];
      }

      const workspaces = await this.dataSource.query<{ id: string }[]>(
        `SELECT DISTINCT "agent"."workspaceId" AS id
        FROM "core"."agent" "agent"
        WHERE "agent"."triggers" @> '[{"type": "CRON"}]'
          AND "agent"."deletedAt" IS NULL`,
      );

      return workspaces.map(({ id }) => id);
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
        const { agentId, agentTriggerId } = trigger.target;
        const eventGroups = trigger.settings.batchMode
          ? chunk(events, AGENT_TRIGGER_RUN_LIMITS.MAX_EVENTS_PER_BATCHED_RUN)
          : events.map((event) => [event]);

        const grantedRunCount = await this.consumeAvailableRuns({
          workspaceId,
          target: trigger.target,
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
              triggerId: agentTriggerId,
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

  getCronSpreadIdentifier: AgentTriggerTargetServiceContract['getCronSpreadIdentifier'] =
    getAgentTriggerCronSpreadIdentifier;

  resolveCronDeduplicationKey: AgentTriggerTargetServiceContract['resolveCronDeduplicationKey'] =
    async ({ workspaceId, trigger }) =>
      `agent-cron:${workspaceId}:${trigger.target.agentId}:${trigger.target.agentTriggerId}`;

  enqueueCronRun: AgentTriggerTargetServiceContract['enqueueCronRun'] = async ({
    trigger,
    application,
    workspaceId,
    firedAt,
  }) => {
    const grantedRunCount = await this.consumeAvailableRuns({
      workspaceId,
      target: trigger.target,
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
        triggerId: trigger.target.agentTriggerId,
        payload: { type: 'CRON', firedAt: firedAt.toISOString() },
      },
      {
        workspaceId,
        applicationUniversalIdentifier: application.universalIdentifier,
      },
    );
  };

  // Only the emitting app's agents, so an event never runs another app's agent
  isListeningToAppEventEmitter: AgentTriggerTargetServiceContract['isListeningToAppEventEmitter'] =
    ({ trigger, emittingApplicationId }) =>
      trigger.applicationId === emittingApplicationId;

  enqueueAppEventRuns: AgentTriggerTargetServiceContract['enqueueAppEventRuns'] =
    async ({ workspaceId, occurrence, triggers }) => {
      for (const { trigger, application } of triggers) {
        const { agentId, agentTriggerId } = trigger.target;
        const runId = `appEvent.${occurrence.id}.${agentId}.${agentTriggerId}`;

        await runOncePerAppEventOccurrence({
          cacheStorage: this.cacheStorage,
          claimKey: `agent-app-event-run:${workspaceId}:${runId}`,
          enqueueRun: async () => {
            const grantedRunCount = await this.consumeAvailableRuns({
              workspaceId,
              target: trigger.target,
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
                  triggerId: agentTriggerId,
                  payload: { type: 'APP_EVENT', occurrence },
                },
                {
                  id: runId,
                  doNotCheckDuplicatesBasedOnPrefix: true,
                  workspaceId,
                  applicationUniversalIdentifier:
                    application.universalIdentifier,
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
          },
        });
      }
    };

  private async consumeAvailableRuns({
    workspaceId,
    target: { agentId, agentTriggerId },
    requestedRunCount,
  }: {
    workspaceId: string;
    target: AgentTriggerTarget;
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
        `Run limit reached for agent ${agentId} in workspace ${workspaceId}: skipping ${requestedRunCount - grantedRunCount} run(s) of trigger ${agentTriggerId}`,
      );
    }

    return grantedRunCount;
  }
}
