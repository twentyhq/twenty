import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyArray } from 'twenty-shared/utils';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { DataSource, Repository } from 'typeorm';

import { CAMPAIGN_JOB_RETRY_LIMIT } from 'src/engine/core-modules/emailing-domain/constants/campaign-job-retry-limit.constant';
import { type CampaignWorkspaceJobData } from 'src/engine/core-modules/emailing-domain/types/campaign-workspace-job-data.type';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { type CampaignProbe } from 'src/modules/emailing/types/campaign-probe.type';

const WORKSPACE_BATCH_SIZE = 50;

// Probes every active workspace with one LIMIT 1 query and queues a job
// only where a campaign matches, the way stale workflow runs are found.
@Injectable()
export class CampaignWorkspaceJobService {
  private readonly logger = new Logger(CampaignWorkspaceJobService.name);

  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectMessageQueue(MessageQueue.campaignQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  async enqueueJobForWorkspacesWithMatchingCampaign({
    jobName,
    probe,
  }: {
    jobName: string;
    probe: CampaignProbe;
  }): Promise<void> {
    const activeWorkspaces = await this.workspaceRepository.find({
      where: { activationStatus: WorkspaceActivationStatus.ACTIVE },
      select: ['id'],
      order: { id: 'ASC' },
    });

    let enqueuedCount = 0;

    for (
      let workspaceIndex = 0;
      workspaceIndex < activeWorkspaces.length;
      workspaceIndex += WORKSPACE_BATCH_SIZE
    ) {
      const batch = activeWorkspaces.slice(
        workspaceIndex,
        workspaceIndex + WORKSPACE_BATCH_SIZE,
      );

      const results = await Promise.allSettled(
        batch.map((workspace) =>
          this.hasMatchingCampaign({ workspaceId: workspace.id, probe }),
        ),
      );

      const matchingWorkspaceIds: string[] = [];

      for (const [index, result] of results.entries()) {
        if (result.status === 'fulfilled' && result.value) {
          matchingWorkspaceIds.push(batch[index].id);
        }

        if (result.status === 'rejected') {
          this.exceptionHandlerService.captureExceptions([result.reason], {
            workspace: { id: batch[index].id },
          });
        }
      }

      if (!isNonEmptyArray(matchingWorkspaceIds)) {
        continue;
      }

      await this.messageQueueService
        .bulkAdd<CampaignWorkspaceJobData>(
          jobName,
          matchingWorkspaceIds.map((workspaceId) => ({
            data: { workspaceId },
            workspaceId,
            isWorkspaceJob: true,
          })),
          { retryLimit: CAMPAIGN_JOB_RETRY_LIMIT },
        )
        .then(() => {
          enqueuedCount += matchingWorkspaceIds.length;
        })
        .catch((error) => {
          this.exceptionHandlerService.captureExceptions([error]);
        });
    }

    this.logger.log(
      `Probed ${activeWorkspaces.length} workspaces for ${jobName}, enqueued ${enqueuedCount} jobs`,
    );
  }

  private async hasMatchingCampaign({
    workspaceId,
    probe,
  }: {
    workspaceId: string;
    probe: CampaignProbe;
  }): Promise<boolean> {
    const schemaName = getWorkspaceSchemaName(workspaceId);

    const result = await this.coreDataSource.query(
      `SELECT 1 FROM ${schemaName}."messageCampaign" WHERE "deletedAt" IS NULL AND (${probe.condition}) LIMIT 1`,
      probe.parameters,
    );

    return result.length > 0;
  }
}
