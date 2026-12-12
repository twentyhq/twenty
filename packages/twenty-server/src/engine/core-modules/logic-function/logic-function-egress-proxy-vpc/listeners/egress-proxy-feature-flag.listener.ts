import { Injectable, Logger } from '@nestjs/common';

import { isNonEmptyArray } from '@sniptt/guards';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FEATURE_FLAG_DISABLED_EVENT } from 'src/engine/core-modules/feature-flag/constants/feature-flag-disabled-event.constant';
import { FEATURE_FLAG_ENABLED_EVENT } from 'src/engine/core-modules/feature-flag/constants/feature-flag-enabled-event.constant';
import { type FeatureFlagEnabledEvent } from 'src/engine/core-modules/feature-flag/types/feature-flag-enabled-event.type';
import {
  MOVE_LOGIC_FUNCTION_EXECUTOR_JOB_NAME,
  type MoveLogicFunctionExecutorJobData,
} from 'src/engine/core-modules/logic-function/logic-function-egress-proxy-vpc/jobs/move-logic-function-executor.job-constants';
import { LogicFunctionDriverType } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { OnCustomBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-custom-batch-event.decorator';
import { type CustomWorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/custom-workspace-batch-event.type';

// Moves the workspace's functions ahead of their runs, which would otherwise each wait for their own move.
@Injectable()
export class EgressProxyFeatureFlagListener {
  private readonly logger = new Logger(EgressProxyFeatureFlagListener.name);

  constructor(
    private readonly twentyConfigService: TwentyConfigService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectMessageQueue(MessageQueue.lambdaVpcMoveQueue)
    private readonly lambdaVpcMoveQueueService: MessageQueueService,
  ) {}

  @OnCustomBatchEvent(FEATURE_FLAG_ENABLED_EVENT)
  async handleFeatureFlagEnabled(
    payload: CustomWorkspaceEventBatch<FeatureFlagEnabledEvent>,
  ): Promise<void> {
    await this.enqueueExecutorMoves(payload);
  }

  @OnCustomBatchEvent(FEATURE_FLAG_DISABLED_EVENT)
  async handleFeatureFlagDisabled(
    payload: CustomWorkspaceEventBatch<FeatureFlagEnabledEvent>,
  ): Promise<void> {
    await this.enqueueExecutorMoves(payload);
  }

  private async enqueueExecutorMoves({
    workspaceId,
    events,
  }: CustomWorkspaceEventBatch<FeatureFlagEnabledEvent>): Promise<void> {
    if (
      !isDefined(workspaceId) ||
      !events.some(
        ({ key }) =>
          key === FeatureFlagKey.IS_LOGIC_FUNCTION_EGRESS_PROXY_ENABLED,
      ) ||
      !this.isLambdaVpcConfigured()
    ) {
      return;
    }

    const { flatLogicFunctionMaps, flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatLogicFunctionMaps',
        'flatApplicationMaps',
      ]);

    // Functions of apps that declare no hosts never go through the proxy, so they stay outside.
    const jobs = Object.values(flatLogicFunctionMaps.byUniversalIdentifier)
      .filter(isDefined)
      .flatMap((flatLogicFunction) => {
        const flatApplication = isDefined(flatLogicFunction.applicationId)
          ? flatApplicationMaps.byId[flatLogicFunction.applicationId]
          : undefined;

        return !isDefined(flatLogicFunction.deletedAt) &&
          isDefined(flatApplication?.allowedOutboundHosts)
          ? [
              {
                data: { workspaceId, logicFunctionId: flatLogicFunction.id },
                workspaceId,
                applicationUniversalIdentifier:
                  flatApplication.universalIdentifier,
              },
            ]
          : [];
      });

    if (jobs.length === 0) {
      return;
    }

    try {
      await this.lambdaVpcMoveQueueService.bulkAdd<MoveLogicFunctionExecutorJobData>(
        MOVE_LOGIC_FUNCTION_EXECUTOR_JOB_NAME,
        jobs,
      );
    } catch (error) {
      // Runs still move their own function, so the flag change goes through.
      this.logger.error(
        `Failed to enqueue Lambda VPC moves for workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private isLambdaVpcConfigured(): boolean {
    return (
      this.twentyConfigService.get('LOGIC_FUNCTION_TYPE') ===
        LogicFunctionDriverType.LAMBDA &&
      isNonEmptyArray(
        this.twentyConfigService.get('LOGIC_FUNCTION_LAMBDA_SUBNET_IDS'),
      )
    );
  }
}
