import { CAMPAIGN_JOB_RETRY_LIMIT } from 'src/engine/core-modules/emailing-domain/constants/campaign-job-retry-limit.constant';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import chunk from 'lodash.chunk';
import { MessageChannelType } from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { CAMPAIGN_MAILBOX_PROVIDERS } from 'twenty-shared/constants';
import { IsNull, Repository } from 'typeorm';

import { EmailingDomainEntity } from 'src/engine/core-modules/emailing-domain/emailing-domain.entity';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type CampaignWorkspaceJobData } from 'src/engine/core-modules/emailing-domain/types/campaign-workspace-job-data.type';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';

const ENQUEUE_BATCH_SIZE = 500;

@Injectable()
export class CampaignSendingWorkspaceService {
  constructor(
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(EmailingDomainEntity)
    private readonly emailingDomainRepository: Repository<EmailingDomainEntity>,
    // eslint-disable-next-line twenty/prefer-workspace-scoped-repository
    @InjectRepository(MessageChannelEntity)
    private readonly messageChannelRepository: Repository<MessageChannelEntity>,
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

  // Campaigns send from an emailing domain or from a personal inbox,
  // so a workspace with either may have campaigns to recover.
  private async findSendingWorkspaceIds(): Promise<string[]> {
    const activeWorkspace = {
      deletedAt: IsNull(),
      activationStatus: WorkspaceActivationStatus.ACTIVE,
    };

    const [emailingDomains, mailboxChannels] = await Promise.all([
      this.emailingDomainRepository.find({
        select: { workspaceId: true },
        where: { workspace: activeWorkspace },
      }),
      this.messageChannelRepository
        .createQueryBuilder('messageChannel')
        .select('messageChannel.workspaceId', 'workspaceId')
        .distinct(true)
        .innerJoin('messageChannel.connectedAccount', 'connectedAccount')
        .innerJoin('messageChannel.workspace', 'workspace')
        .where('messageChannel.type = :type', {
          type: MessageChannelType.EMAIL,
        })
        .andWhere('connectedAccount.provider IN (:...providers)', {
          providers: CAMPAIGN_MAILBOX_PROVIDERS,
        })
        .andWhere("connectedAccount.scope = 'USER'")
        .andWhere('workspace.deletedAt IS NULL')
        .andWhere('workspace.activationStatus = :activationStatus', {
          activationStatus: WorkspaceActivationStatus.ACTIVE,
        })
        .getRawMany<{ workspaceId: string }>(),
    ]);

    return [
      ...new Set(
        [...emailingDomains, ...mailboxChannels].map(
          ({ workspaceId }) => workspaceId,
        ),
      ),
    ];
  }
}
