import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationDevelopmentService } from 'src/engine/core-modules/application/application-development/application-development.service';
import { type ApplyApplicationJobStatusDTO } from 'src/engine/core-modules/application/application-development/dtos/apply-application-job-status.dto';
import { type TriggerApplyApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/trigger-apply-application.input';
import {
  APPLY_APPLICATION_JOB_NAME,
  APPLY_APPLICATION_JOB_PRIORITY,
} from 'src/engine/core-modules/application/application-development/jobs/apply-application.job-constants';
import { type ApplyApplicationJobData } from 'src/engine/core-modules/application/application-development/types/apply-application-job-data.type';
import { buildApplyApplicationJobStatus } from 'src/engine/core-modules/application/application-development/utils/build-apply-application-job-status.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueJobIdPrefix } from 'src/engine/core-modules/message-queue/utils/get-queue-job-id-prefix.util';

type ApplyJobTarget = {
  universalIdentifier: string;
  workspaceId: string;
};

const buildApplyApplicationJobId = ({
  universalIdentifier,
  workspaceId,
}: ApplyJobTarget) => `apply-application.${workspaceId}.${universalIdentifier}`;

@Injectable()
export class ApplicationApplyJobService {
  constructor(
    private readonly applicationDevelopmentService: ApplicationDevelopmentService,
    private readonly cacheLockService: CacheLockService,
    @InjectMessageQueue(MessageQueue.applicationUpgradeQueue)
    private readonly applicationUpgradeQueueService: MessageQueueService,
  ) {}

  async triggerApplyApplication({
    manifest,
    installedApplications,
    inferDeletionFromMissingEntities,
    approvedDeletionUniversalIdentifiers,
    workspaceId,
    workspaceCustomApplicationId,
  }: TriggerApplyApplicationInput & {
    workspaceId: string;
    workspaceCustomApplicationId: string;
  }): Promise<{ jobId: string }> {
    const { universalIdentifier } = manifest.application;
    const data: ApplyApplicationJobData = {
      workspaceId,
      manifest,
      installedApplications: installedApplications ?? undefined,
      inferDeletionFromMissingEntities:
        await this.applicationDevelopmentService.validateSyncAndResolveDeletionInferenceOrThrow(
          {
            manifest,
            inferDeletionFromMissingEntities,
            workspaceId,
            workspaceCustomApplicationId,
          },
        ),
      approvedDeletionUniversalIdentifiers,
    };

    return this.cacheLockService.withLock(
      () => this.enqueueApplyJobOrThrow({ universalIdentifier, data }),
      `apply-application-job:${workspaceId}:${universalIdentifier}`,
    );
  }

  async findApplyApplicationJobStatus({
    universalIdentifier,
    workspaceId,
    jobId,
  }: ApplyJobTarget & {
    jobId: string;
  }): Promise<ApplyApplicationJobStatusDTO | null> {
    if (
      getQueueJobIdPrefix(jobId) !==
      buildApplyApplicationJobId({ universalIdentifier, workspaceId })
    ) {
      return null;
    }

    const job = (
      await this.applicationUpgradeQueueService.getJobs<ApplyApplicationJobData>(
        [jobId],
      )
    )[jobId];

    return isDefined(job)
      ? buildApplyApplicationJobStatus({ jobId, job })
      : null;
  }

  // The manifest can differ from the one in flight, so its job cannot be handed back
  private async enqueueApplyJobOrThrow({
    universalIdentifier,
    data,
  }: {
    universalIdentifier: string;
    data: ApplyApplicationJobData;
  }): Promise<{ jobId: string }> {
    const { workspaceId } = data;
    const jobIdPrefix = buildApplyApplicationJobId({
      universalIdentifier,
      workspaceId,
    });
    const inFlightJobs =
      await this.applicationUpgradeQueueService.getInFlightJobs();
    const jobId = inFlightJobs.some(
      ({ id }) => isDefined(id) && getQueueJobIdPrefix(id) === jobIdPrefix,
    )
      ? undefined
      : await this.applicationUpgradeQueueService.add<ApplyApplicationJobData>(
          APPLY_APPLICATION_JOB_NAME,
          data,
          {
            id: jobIdPrefix,
            priority: APPLY_APPLICATION_JOB_PRIORITY,
            workspaceId,
            applicationUniversalIdentifier: universalIdentifier,
          },
        );

    if (!isDefined(jobId)) {
      throw new ApplicationException(
        `Application ${universalIdentifier} is already being applied`,
        ApplicationExceptionCode.INVALID_INPUT,
        {
          userFriendlyMessage: msg`This application is already being applied. Please wait for it to finish before applying it again.`,
        },
      );
    }

    return { jobId };
  }
}
