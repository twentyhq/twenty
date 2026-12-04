import { CAMPAIGN_JOB_RETRY_LIMIT } from 'src/engine/core-modules/emailing-domain/constants/campaign-job-retry-limit.constant';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import chunk from 'lodash.chunk';
import { CAMPAIGN_SENDING_PROVIDERS } from 'twenty-shared/constants';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { In, IsNull, Repository } from 'typeorm';

import { type CampaignWorkspaceJobData } from 'src/engine/core-modules/emailing-domain/types/campaign-workspace-job-data.type';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

const ENQUEUE_BATCH_SIZE = 500;

@Injectable()
export class CampaignSendingWorkspaceService {
  constructor(
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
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
    const connectedAccounts = await this.connectedAccountRepository.find({
      select: { workspaceId: true },
      where: {
        provider: In(CAMPAIGN_SENDING_PROVIDERS),
        workspace: {
          deletedAt: IsNull(),
          activationStatus: WorkspaceActivationStatus.ACTIVE,
        },
      },
    });

    return [
      ...new Set(connectedAccounts.map(({ workspaceId }) => workspaceId)),
    ];
  }
}
