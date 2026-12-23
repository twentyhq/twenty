import { Injectable } from '@nestjs/common';

import {
  type EnqueueJobItem,
  type EnqueueJobResult,
  type EnqueueJobsResult,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { findActiveFlatApplicationById } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-id.util';
import { buildJobStatus } from 'src/engine/core-modules/message-queue/utils/build-job-status.util';
import { ENQUEUE_JOB_LIMITER_MAX_INTERVAL_MS } from 'src/engine/core-modules/application/application-job/constants/enqueue-job-limiter-max-interval-ms.constant';
import { ENQUEUE_JOB_LIMITER_MIN_INTERVAL_MS } from 'src/engine/core-modules/application/application-job/constants/enqueue-job-limiter-min-interval-ms.constant';
import { ENQUEUE_JOB_DEFAULT_RETRY_LIMIT } from 'src/engine/core-modules/application/application-job/constants/enqueue-job-default-retry-limit.constant';
import { ENQUEUE_JOB_PRIORITY } from 'src/engine/core-modules/application/application-job/constants/enqueue-job-priority.constant';
import { MAX_JOBS_PER_STATUS_READ } from 'src/engine/core-modules/application/application-job/constants/max-jobs-per-status-read.constant';
import { type EnqueueJobInputDTO } from 'src/engine/core-modules/application/application-job/dtos/enqueue-job.input';
import { type EnqueueJobsInputDTO } from 'src/engine/core-modules/application/application-job/dtos/enqueue-jobs.input';
import { type JobStatusDTO } from 'src/engine/core-modules/message-queue/dtos/job-status.dto';
import { isValidMessageQueueLimiter } from 'src/engine/core-modules/message-queue/utils/is-valid-message-queue-limiter.util';
import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { buildQueueJobId } from 'src/engine/core-modules/application/application-job/utils/build-queue-job-id.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import {
  LogicFunctionTriggerJob,
  type LogicFunctionTriggerJobData,
} from 'src/engine/core-modules/logic-function/logic-function-trigger/jobs/logic-function-trigger.job';
import { LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF } from 'src/engine/core-modules/logic-function/logic-function-trigger/constants/logic-function-queue-retry-backoff.constant';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class ApplicationJobService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectMessageQueue(MessageQueue.logicFunctionQueue)
    private readonly messageQueueService: MessageQueueService,
  ) {}

  async enqueueJob({
    applicationId,
    workspaceId,
    userId,
    userWorkspaceId,
    limits,
    input,
  }: {
    applicationId: string;
    workspaceId: string;
    userId: string | null;
    userWorkspaceId: string | null;
    limits: AccessLimit[];
    input: EnqueueJobInputDTO;
  }): Promise<EnqueueJobResult> {
    const { enqueued, logicFunctionUniversalIdentifier, jobIds } =
      await this.enqueueJobs({
        applicationId,
        workspaceId,
        userId,
        userWorkspaceId,
        limits,
        input: {
          logicFunctionUniversalIdentifier:
            input.logicFunctionUniversalIdentifier,
          jobs: [{ payload: input.payload ?? {}, jobId: input.jobId }],
          retryLimit: input.retryLimit,
          delayMs: input.delayMs,
        },
      });

    return { enqueued, logicFunctionUniversalIdentifier, jobId: jobIds[0] };
  }

  async enqueueJobs({
    applicationId,
    workspaceId,
    userId,
    userWorkspaceId,
    limits,
    input,
  }: {
    applicationId: string;
    workspaceId: string;
    userId: string | null;
    userWorkspaceId: string | null;
    limits: AccessLimit[];
    input: EnqueueJobsInputDTO;
  }): Promise<EnqueueJobsResult> {
    const { logicFunctionUniversalIdentifier, limiter } = input;

    const jobItems = this.getJobItems(input);

    this.validateLimiterOrThrow(input);

    const { flatLogicFunctionMaps, flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatLogicFunctionMaps',
        'flatApplicationMaps',
      ]);

    const flatLogicFunction = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: flatLogicFunctionMaps,
      universalIdentifier: logicFunctionUniversalIdentifier,
    });

    const application = findActiveFlatApplicationById(
      flatApplicationMaps,
      applicationId,
    );

    if (!isDefined(application)) {
      throw new ApplicationException(
        `Application ${applicationId} not found`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    if (
      !isDefined(flatLogicFunction) ||
      isDefined(flatLogicFunction.deletedAt) ||
      flatLogicFunction.applicationId !== applicationId
    ) {
      throw new ApplicationException(
        `Logic function ${logicFunctionUniversalIdentifier} not found in this application`,
        ApplicationExceptionCode.LOGIC_FUNCTION_NOT_FOUND,
      );
    }

    const jobIds = jobItems.map((jobItem) => jobItem.jobId ?? v4());

    const { jobs, availableBytes } =
      await this.messageQueueService.bulkAdd<LogicFunctionTriggerJobData>(
        LogicFunctionTriggerJob.name,
        jobItems.map((jobItem, index) => ({
          data: {
            logicFunctionId: flatLogicFunction.id,
            workspaceId,
            payload: jobItem.payload ?? {},
            ...(isDefined(userId) ? { userId } : {}),
            ...(isDefined(userWorkspaceId) ? { userWorkspaceId } : {}),
            limits,
          },
          jobId: buildQueueJobId({ workspaceId, jobId: jobIds[index] }),
          isJobIdGenerated: !isDefined(jobItem.jobId),
          workspaceId,
          applicationUniversalIdentifier: application.universalIdentifier,
        })),
        {
          retryLimit:
            input.retryLimit ??
            flatLogicFunction.retryLimit ??
            ENQUEUE_JOB_DEFAULT_RETRY_LIMIT,
          backoff: LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF,
          priority: ENQUEUE_JOB_PRIORITY,
          doNotCheckDuplicatesBasedOnPrefix: true,
          ...(isDefined(input.delayMs) ? { delay: input.delayMs } : {}),
          ...(isDefined(limiter)
            ? {
                limiter,
                groupKey: `logicFunction:${flatLogicFunction.id}:limiter:${limiter.max}:${limiter.durationMs}`,
              }
            : {}),
        },
      );

    const enqueuedJobsByQueueJobId = new Map(
      jobs.map((enqueuedJob) => [enqueuedJob.jobId, enqueuedJob]),
    );

    return {
      enqueued: true,
      logicFunctionUniversalIdentifier,
      enqueuedJobsCount: jobItems.length,
      jobIds,
      jobs: jobIds.flatMap((jobId) => {
        const enqueuedJob = enqueuedJobsByQueueJobId.get(
          buildQueueJobId({ workspaceId, jobId }),
        );

        return isDefined(enqueuedJob)
          ? [
              {
                jobId,
                sizeBytes: enqueuedJob.sizeBytes,
                scheduledAt: enqueuedJob.scheduledAt,
              },
            ]
          : [];
      }),
      availableBytes,
    };
  }

  async getJobs({
    workspaceId,
    jobIds,
  }: {
    workspaceId: string;
    jobIds: string[];
  }): Promise<JobStatusDTO[]> {
    if (jobIds.length > MAX_JOBS_PER_STATUS_READ) {
      throw new ApplicationException(
        `Cannot read more than ${MAX_JOBS_PER_STATUS_READ} jobs at once`,
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    const jobsByQueueJobId = await this.messageQueueService.getJobs(
      jobIds.map((jobId) => buildQueueJobId({ workspaceId, jobId })),
    );

    return jobIds.flatMap((jobId) => {
      const job = jobsByQueueJobId[buildQueueJobId({ workspaceId, jobId })];

      if (!isDefined(job)) {
        return [];
      }

      return [buildJobStatus({ jobId, job })];
    });
  }

  private validateLimiterOrThrow({
    limiter,
    delayMs,
  }: Pick<EnqueueJobsInputDTO, 'limiter' | 'delayMs'>): void {
    if (!isDefined(limiter)) {
      return;
    }

    if (isDefined(delayMs)) {
      throw new ApplicationException(
        'Provide either delayMs or limiter, not both',
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    const intervalMs = limiter.durationMs / limiter.max;

    if (
      !isValidMessageQueueLimiter(limiter) ||
      !Number.isInteger(limiter.durationMs) ||
      intervalMs < ENQUEUE_JOB_LIMITER_MIN_INTERVAL_MS ||
      intervalMs > ENQUEUE_JOB_LIMITER_MAX_INTERVAL_MS
    ) {
      throw new ApplicationException(
        `limiter max and durationMs must be positive integers with durationMs / max between ${ENQUEUE_JOB_LIMITER_MIN_INTERVAL_MS} and ${ENQUEUE_JOB_LIMITER_MAX_INTERVAL_MS} ms`,
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }
  }

  private getJobItems(input: EnqueueJobsInputDTO): EnqueueJobItem[] {
    if (isDefined(input.jobs) && isDefined(input.payloads)) {
      throw new ApplicationException(
        'Provide either jobs or payloads, not both',
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    if (isDefined(input.jobs)) {
      const callerSuppliedJobIds = input.jobs
        .map((job) => job.jobId)
        .filter(isDefined);

      if (new Set(callerSuppliedJobIds).size !== callerSuppliedJobIds.length) {
        throw new ApplicationException(
          'Job ids must be unique within a batch',
          ApplicationExceptionCode.INVALID_INPUT,
        );
      }

      return input.jobs;
    }

    if (isDefined(input.payloads)) {
      return input.payloads.map((payload) => ({ payload }));
    }

    throw new ApplicationException(
      'Either jobs or payloads must be provided',
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }
}
