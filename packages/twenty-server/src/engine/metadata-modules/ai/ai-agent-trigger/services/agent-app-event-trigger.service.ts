import { Injectable, Logger } from '@nestjs/common';

import { type EventOccurrence } from 'twenty-shared/application';

import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { AGENT_APP_EVENT_RUN_CLAIM_TTL_MS } from 'src/engine/metadata-modules/ai/ai-agent-trigger/constants/agent-app-event-run-claim-ttl-ms.const';
import { RunAgentTriggerJob } from 'src/engine/metadata-modules/ai/ai-agent-trigger/jobs/run-agent-trigger.job';
import { AgentTriggerThrottlerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-throttler.service';
import { type RunAgentTriggerJobData } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/run-agent-trigger-job-data.type';
import { findAgentAppEventTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/find-agent-app-event-triggers.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class AgentAppEventTriggerService {
  private readonly logger = new Logger(AgentAppEventTriggerService.name);

  constructor(
    @InjectMessageQueue(MessageQueue.aiQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly agentTriggerThrottlerService: AgentTriggerThrottlerService,
    @InjectCacheStorage(CacheStorageNamespace.EngineWorkspace)
    private readonly cacheStorage: CacheStorageService,
  ) {}

  async triggerAgents({
    workspaceId,
    applicationId,
    eventUniversalIdentifier,
    occurrence,
  }: {
    workspaceId: string;
    applicationId: string;
    eventUniversalIdentifier: string;
    occurrence: EventOccurrence;
  }): Promise<void> {
    const { flatAgentMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatAgentMaps'],
    );

    for (const { flatAgent, trigger } of findAgentAppEventTriggers({
      flatAgentMaps,
      applicationId,
      eventUniversalIdentifier,
    })) {
      const runId = `appEvent.${occurrence.id}.${flatAgent.id}.${trigger.id}`;
      const claimKey = `agent-app-event-run:${workspaceId}:${runId}`;

      // A retried emission of the same occurrence must not spend another run
      const hasClaimedOccurrence = await this.cacheStorage.setIfAbsent(
        claimKey,
        true,
        AGENT_APP_EVENT_RUN_CLAIM_TTL_MS,
      );

      if (!hasClaimedOccurrence) {
        continue;
      }

      let grantedRunCount = 0;
      let isEnqueued = false;

      try {
        grantedRunCount =
          await this.agentTriggerThrottlerService.consumeAvailableRuns({
            workspaceId,
            agentId: flatAgent.id,
            requestedRunCount: 1,
          });

        if (grantedRunCount === 0) {
          this.logger.warn(
            `Run limit reached for agent ${flatAgent.id} in workspace ${workspaceId}: skipping trigger ${trigger.id}`,
          );

          continue;
        }

        await this.messageQueueService.add<RunAgentTriggerJobData>(
          RunAgentTriggerJob.name,
          {
            workspaceId,
            agentId: flatAgent.id,
            triggerId: trigger.id,
            payload: { type: 'APP_EVENT', occurrence },
          },
          {
            id: runId,
            doNotCheckDuplicatesBasedOnPrefix: true,
            workspaceId,
            applicationUniversalIdentifier:
              flatAgent.applicationUniversalIdentifier,
          },
        );
        isEnqueued = true;
      } catch (error) {
        if (grantedRunCount > 0) {
          await this.agentTriggerThrottlerService.refundRuns({
            workspaceId,
            agentId: flatAgent.id,
            runCount: grantedRunCount,
          });
        }

        throw error;
      } finally {
        if (!isEnqueued) {
          await this.cacheStorage.del(claimKey);
        }
      }
    }
  }
}
