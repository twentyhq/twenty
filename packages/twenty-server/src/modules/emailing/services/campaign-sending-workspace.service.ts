import { CAMPAIGN_JOB_RETRY_LIMIT } from 'src/engine/core-modules/emailing-domain/constants/campaign-job-retry-limit.constant';
import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import chunk from 'lodash.chunk';
import { MessageCampaignStatus } from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { DataSource, Repository } from 'typeorm';

import { type CampaignWorkspaceJobData } from 'src/engine/core-modules/emailing-domain/types/campaign-workspace-job-data.type';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

const ENQUEUE_BATCH_SIZE = 500;
const LOOKUP_BATCH_SIZE = 50;

@Injectable()
export class CampaignSendingWorkspaceService {
  constructor(
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
    @InjectMessageQueue(MessageQueue.campaignQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly exceptionHandlerService: ExceptionHandlerService,
  ) {}

  async enqueueJobForEachSendingWorkspace(jobName: string): Promise<void> {
    const workspaceIds = await this.findSendingWorkspaceIds();

    for (const workspaceIdsBatch of chunk(workspaceIds, ENQUEUE_BATCH_SIZE)) {
      await this.messageQueueService
        .bulkAdd<CampaignWorkspaceJobData>(
          jobName,
          workspaceIdsBatch.map((workspaceId) => ({
            data: { workspaceId },
            workspaceId,
            isWorkspaceJob: true,
          })),
          { retryLimit: CAMPAIGN_JOB_RETRY_LIMIT },
        )
        .catch((error) => {
          this.exceptionHandlerService.captureExceptions([error]);
        });
    }
  }

  private async findSendingWorkspaceIds(): Promise<string[]> {
    const workspaces = await this.workspaceRepository.find({
      select: { id: true },
      where: { activationStatus: WorkspaceActivationStatus.ACTIVE },
    });

    const sendingWorkspaceIds: string[] = [];

    for (const workspacesBatch of chunk(workspaces, LOOKUP_BATCH_SIZE)) {
      const hasNonDraftCampaign = await Promise.all(
        workspacesBatch.map(({ id }) => this.hasNonDraftCampaign(id)),
      );

      sendingWorkspaceIds.push(
        ...workspacesBatch
          .filter((_, index) => hasNonDraftCampaign[index])
          .map(({ id }) => id),
      );
    }

    return sendingWorkspaceIds;
  }

  private async hasNonDraftCampaign(workspaceId: string): Promise<boolean> {
    const schemaName = getWorkspaceSchemaName(workspaceId);

    const nonDraftCampaigns = await this.coreDataSource
      .query(
        `SELECT 1 FROM ${schemaName}."messageCampaign" WHERE "status" <> $1 LIMIT 1`,
        [MessageCampaignStatus.DRAFT],
      )
      .catch((error) => {
        this.exceptionHandlerService.captureExceptions([error], {
          workspace: { id: workspaceId },
        });

        return [];
      });

    return nonDraftCampaigns.length > 0;
  }
}
