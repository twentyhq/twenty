import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { DataSource } from 'typeorm';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { InjectCacheStorage } from 'src/engine/core-modules/cache-storage/decorators/cache-storage.decorator';
import { CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { ApplicationRepeatedEventRecorderService } from 'src/engine/core-modules/event-logs/emit/application-repeated-event-recorder.service';
import { LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF } from 'src/engine/core-modules/logic-function/logic-function-trigger/constants/logic-function-queue-retry-backoff.constant';
import {
  LogicFunctionTriggerJob,
  type LogicFunctionTriggerJobData,
} from 'src/engine/core-modules/logic-function/logic-function-trigger/jobs/logic-function-trigger.job';
import { buildLogicFunctionRecordEventJobData } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/database-event/utils/build-logic-function-record-event-job-data.util';
import { buildLogicFunctionTriggerJobIds } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/database-event/utils/build-logic-function-trigger-job-ids';
import { buildApplicationJobMemoryLimitLogEntry } from 'src/engine/core-modules/logic-function/logic-function-trigger/utils/build-application-job-memory-limit-log-entry.util';
import { buildApplicationJobThrottledLogEntry } from 'src/engine/core-modules/logic-function/logic-function-trigger/utils/build-application-job-throttled-log-entry.util';
import { collectLogicFunctionTriggers } from 'src/engine/core-modules/logic-function/logic-function-trigger/utils/collect-logic-function-triggers.util';
import { findDispatchableLogicFunctionTriggers } from 'src/engine/core-modules/logic-function/logic-function-trigger/utils/find-dispatchable-logic-function-triggers.util';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { type QueueJobToAdd } from 'src/engine/core-modules/message-queue/drivers/interfaces/message-queue-driver.interface';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueException } from 'src/engine/core-modules/message-queue/message-queue.exception';
import { ApplicationJobEnqueueThrottlerService } from 'src/engine/core-modules/message-queue/services/application-job-enqueue-throttler.service';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { ThrottlerException } from 'src/engine/core-modules/throttler/throttler.exception';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { type TriggerTargetService } from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import { type LogicFunctionTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { runOncePerAppEventOccurrence } from 'src/engine/metadata-modules/event-metadata/utils/run-once-per-app-event-occurrence.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type LogicFunctionTriggerTargetServiceContract =
  TriggerTargetService<LogicFunctionTriggerTarget>;

type LogicFunctionRunToEnqueue = {
  data: LogicFunctionTriggerJobData;
  jobId?: string;
  retryLimit: number;
};

const DEFAULT_RETRY_LIMIT = 3;
const DEFAULT_CRON_RETRY_LIMIT = 10;

@Injectable()
export class LogicFunctionTriggerTargetService implements LogicFunctionTriggerTargetServiceContract {
  readonly type = 'LOGIC_FUNCTION';

  private readonly logger = new Logger(LogicFunctionTriggerTargetService.name);

  constructor(
    @InjectMessageQueue(MessageQueue.logicFunctionQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationJobEnqueueThrottlerService: ApplicationJobEnqueueThrottlerService,
    private readonly applicationRepeatedEventRecorderService: ApplicationRepeatedEventRecorderService,
    @InjectCacheStorage(CacheStorageNamespace.EngineWorkspace)
    private readonly cacheStorage: CacheStorageService,
    private readonly triggerRowsReadinessService: TriggerRowsReadinessService,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  // The enqueue throttle is keyed on the registration
  isApplicationReady: LogicFunctionTriggerTargetServiceContract['isApplicationReady'] =
    (application) => isDefined(application.applicationRegistrationId);

  findTriggers: LogicFunctionTriggerTargetServiceContract['findTriggers'] =
    async (workspaceId) => {
      // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
      if (
        !(await this.triggerRowsReadinessService.areTriggerRowsReady(
          'LOGIC_FUNCTION',
        ))
      ) {
        const { flatLogicFunctionMaps } =
          await this.workspaceCacheService.getOrRecompute(workspaceId, [
            'flatLogicFunctionMaps',
          ]);

        return collectLogicFunctionTriggers(flatLogicFunctionMaps);
      }

      const { flatTriggerMaps, flatLogicFunctionMaps } =
        await this.workspaceCacheService.getOrRecompute(workspaceId, [
          'flatTriggerMaps',
          'flatLogicFunctionMaps',
        ]);

      return findDispatchableLogicFunctionTriggers({
        flatTriggerMaps,
        flatLogicFunctionMaps,
      });
    };

  // TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
  findWorkspaceIdsHavingCronTriggersOutsideTriggerRows: LogicFunctionTriggerTargetServiceContract['findWorkspaceIdsHavingCronTriggersOutsideTriggerRows'] =
    async () => {
      if (
        await this.triggerRowsReadinessService.areTriggerRowsReady(
          'LOGIC_FUNCTION',
        )
      ) {
        return [];
      }

      const workspaces = await this.dataSource.query<{ id: string }[]>(
        `SELECT DISTINCT "logicFunction"."workspaceId" AS id
        FROM "core"."logicFunction" "logicFunction"
        WHERE "logicFunction"."cronTriggerSettings" IS NOT NULL
          AND "logicFunction"."deletedAt" IS NULL`,
      );

      return workspaces.map(({ id }) => id);
    };

  enqueueRecordEventRuns: LogicFunctionTriggerTargetServiceContract['enqueueRecordEventRuns'] =
    async ({ workspaceEventBatch, matches, dispatchId }) => {
      const { workspaceId } = workspaceEventBatch;
      const runsByApplicationId = new Map<
        string,
        { application: FlatApplication; runs: LogicFunctionRunToEnqueue[] }
      >();

      for (const { trigger, application, events } of matches) {
        const applicationRuns = runsByApplicationId.get(application.id) ?? {
          application,
          runs: [],
        };

        applicationRuns.runs.push(
          ...buildLogicFunctionRecordEventJobData({
            workspaceEventBatch,
            logicFunctionId: trigger.target.logicFunctionId,
            batchMode: trigger.settings.batchMode,
            events,
          }).map((data) => ({
            data,
            retryLimit: trigger.target.retryLimit ?? DEFAULT_RETRY_LIMIT,
          })),
        );
        runsByApplicationId.set(application.id, applicationRuns);
      }

      for (const { application, runs } of runsByApplicationId.values()) {
        const jobIds = isDefined(dispatchId)
          ? buildLogicFunctionTriggerJobIds({
              triggerJobId: dispatchId,
              logicFunctionPayloads: runs.map(({ data }) => data),
            })
          : [];

        // An application over its limits loses these runs; the next application still gets its own
        await this.ignoreRefusal(
          this.enqueueRunsOrRecordRefusal({
            workspaceId,
            application,
            runs: runs.map((run, index) => ({ ...run, jobId: jobIds[index] })),
          }),
        );
      }
    };

  getCronSpreadIdentifier: LogicFunctionTriggerTargetServiceContract['getCronSpreadIdentifier'] =
    (trigger) => trigger.target.logicFunctionUniversalIdentifier;

  resolveCronDeduplicationKey: LogicFunctionTriggerTargetServiceContract['resolveCronDeduplicationKey'] =
    async ({ workspaceId, trigger }) =>
      `logic-function-cron:${workspaceId}:${trigger.target.logicFunctionId}`;

  enqueueCronRun: LogicFunctionTriggerTargetServiceContract['enqueueCronRun'] =
    async ({ trigger, application, workspaceId }) => {
      await this.ignoreRefusal(
        this.enqueueRunsOrRecordRefusal({
          workspaceId,
          application,
          runs: [
            {
              data: {
                logicFunctionId: trigger.target.logicFunctionId,
                workspaceId,
                payload: {},
              },
              retryLimit: trigger.target.retryLimit ?? DEFAULT_CRON_RETRY_LIMIT,
            },
          ],
        }),
      );
    };

  // Only the emitting app's functions, so an event never runs another app's code
  isListeningToAppEventEmitter: LogicFunctionTriggerTargetServiceContract['isListeningToAppEventEmitter'] =
    ({ trigger, emittingApplicationId }) =>
      trigger.applicationId === emittingApplicationId;

  enqueueAppEventRuns: LogicFunctionTriggerTargetServiceContract['enqueueAppEventRuns'] =
    async ({
      workspaceId,
      emittingApplicationId,
      eventUniversalIdentifier,
      occurrence,
      triggers,
    }) => {
      const [{ application }] = triggers;

      // The queue forgets completed job ids after a few hours, the claim keeps a retry from rerunning
      await runOncePerAppEventOccurrence({
        cacheStorage: this.cacheStorage,
        claimKey: `logic-function-app-event-run:${workspaceId}:${emittingApplicationId}:${eventUniversalIdentifier}:appEvent.${occurrence.id}`,
        enqueueRun: async () => {
          await this.enqueueRunsOrRecordRefusal({
            workspaceId,
            application,
            runs: triggers.map(({ trigger }) => ({
              data: {
                logicFunctionId: trigger.target.logicFunctionId,
                workspaceId,
                payload: occurrence,
              },
              jobId: `appEvent.${occurrence.id}.${trigger.target.logicFunctionId}`,
              retryLimit: trigger.target.retryLimit ?? DEFAULT_RETRY_LIMIT,
            })),
          });

          return true;
        },
      });
    };

  private async ignoreRefusal(enqueue: Promise<void>): Promise<void> {
    try {
      await enqueue;
    } catch (error) {
      if (!isEnqueueRefusal(error)) {
        throw error;
      }
    }
  }

  // Rethrows the refusal once recorded, so each caller decides whether it is reported
  private async enqueueRunsOrRecordRefusal({
    workspaceId,
    application,
    runs,
  }: {
    workspaceId: string;
    application: FlatApplication;
    runs: LogicFunctionRunToEnqueue[];
  }): Promise<void> {
    const { applicationRegistrationId } = application;

    if (!isDefined(applicationRegistrationId) || runs.length === 0) {
      return;
    }

    // The queue takes one retry limit per call, so jobs are added per limit
    const jobsByRetryLimit = new Map<
      number,
      QueueJobToAdd<LogicFunctionTriggerJobData>[]
    >();

    for (const { data, jobId, retryLimit } of runs) {
      jobsByRetryLimit.set(retryLimit, [
        ...(jobsByRetryLimit.get(retryLimit) ?? []),
        {
          data: {
            ...data,
            applicationUniversalIdentifier: application.universalIdentifier,
          },
          jobId,
          workspaceId,
          applicationUniversalIdentifier: application.universalIdentifier,
        },
      ]);
    }

    try {
      await this.applicationJobEnqueueThrottlerService.throttleOrThrow({
        applicationId: application.id,
        applicationRegistrationId,
        jobCount: runs.length,
      });

      for (const [retryLimit, jobs] of jobsByRetryLimit) {
        await this.messageQueueService.bulkAdd<LogicFunctionTriggerJobData>(
          LogicFunctionTriggerJob.name,
          jobs,
          {
            retryLimit,
            backoff: LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF,
            doNotCheckDuplicatesBasedOnPrefix: true,
          },
        );
      }
    } catch (error) {
      if (!isEnqueueRefusal(error)) {
        throw error;
      }

      this.logger.warn(
        `Enqueue refused for application ${application.id} in workspace ${workspaceId}: skipping ${runs.length} logic function trigger(s): ${error.message}`,
      );
      this.applicationRepeatedEventRecorderService.record({
        entry:
          error instanceof ThrottlerException
            ? buildApplicationJobThrottledLogEntry({ workspaceId, application })
            : buildApplicationJobMemoryLimitLogEntry({
                workspaceId,
                application,
                exception: error,
              }),
        occurrenceCount: runs.length,
      });

      throw error;
    }
  }
}

const isEnqueueRefusal = (
  error: unknown,
): error is ThrottlerException | MessageQueueException =>
  error instanceof ThrottlerException || error instanceof MessageQueueException;
