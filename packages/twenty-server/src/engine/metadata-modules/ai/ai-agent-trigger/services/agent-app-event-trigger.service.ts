import { Injectable, Logger } from '@nestjs/common';

import { type EventOccurrence } from 'twenty-shared/application';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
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
      const grantedRunCount =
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
          id: `appEvent.${occurrence.id}.${flatAgent.id}.${trigger.id}`,
          doNotCheckDuplicatesBasedOnPrefix: true,
          workspaceId,
          applicationUniversalIdentifier:
            flatAgent.applicationUniversalIdentifier,
        },
      );
    }
  }
}
