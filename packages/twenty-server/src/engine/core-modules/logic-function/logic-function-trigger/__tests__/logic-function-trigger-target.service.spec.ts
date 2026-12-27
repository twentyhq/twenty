import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';

import { type EventOccurrence } from 'twenty-shared/application';

import type { ObjectRecordEvent } from 'twenty-shared/database-events';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { ApplicationRepeatedEventRecorderService } from 'src/engine/core-modules/event-logs/emit/application-repeated-event-recorder.service';
import { LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF } from 'src/engine/core-modules/logic-function/logic-function-trigger/constants/logic-function-queue-retry-backoff.constant';
import { LogicFunctionTriggerTargetService } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-trigger-target.service';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import {
  MessageQueueException,
  MessageQueueExceptionCode,
} from 'src/engine/core-modules/message-queue/message-queue.exception';
import { ApplicationJobEnqueueThrottlerService } from 'src/engine/core-modules/message-queue/services/application-job-enqueue-throttler.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import {
  ThrottlerException,
  ThrottlerExceptionCode,
} from 'src/engine/core-modules/throttler/throttler.exception';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import {
  type DispatchableAppEventTrigger,
  type DispatchableCronTrigger,
  type DispatchableDatabaseEventTrigger,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type TriggerRecordEventMatch } from 'src/engine/core-modules/trigger/types/trigger-target-service.type';
import { type LogicFunctionTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';

const WORKSPACE_ID = 'workspace-id';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const QUEUE_SETTINGS = {
  backoff: LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF,
  doNotCheckDuplicatesBasedOnPrefix: true,
};

const OCCURRENCE: EventOccurrence = {
  id: 'occurrence-id',
  type: 'messageAdded',
  occurredAt: '2026-11-30T10:00:00.000Z',
  properties: { text: 'Hello' },
};

const buildApplication = (
  id: string,
  overrides: Partial<FlatApplication> = {},
) =>
  ({
    id,
    universalIdentifier: `${id}-universal-identifier`,
    applicationRegistrationId: `${id}-registration`,
    version: '1.0.0',
    ...overrides,
  }) as FlatApplication;

const FIRST_APPLICATION = buildApplication('first-application');
const SECOND_APPLICATION = buildApplication('second-application');

const buildTriggerBase = ({
  logicFunctionId,
  application,
  retryLimit = null,
}: {
  logicFunctionId: string;
  application: FlatApplication;
  retryLimit?: number | null;
}) => ({
  universalIdentifier: `${logicFunctionId}-universal-identifier`,
  applicationId: application.id,
  target: {
    type: 'LOGIC_FUNCTION' as const,
    logicFunctionId,
    logicFunctionUniversalIdentifier: `${logicFunctionId}-function-universal-identifier`,
    retryLimit,
  },
});

const buildEvents = (count: number): ObjectRecordEvent[] =>
  Array.from(
    { length: count },
    (_, index) =>
      ({
        recordId: `record-${index + 1}`,
        properties: { after: {} },
      }) as ObjectRecordEvent,
  );

const buildMatch = ({
  logicFunctionId,
  application = FIRST_APPLICATION,
  retryLimit,
  eventCount = 1,
}: {
  logicFunctionId: string;
  application?: FlatApplication;
  retryLimit?: number | null;
  eventCount?: number;
}): TriggerRecordEventMatch<LogicFunctionTriggerTarget> => {
  const trigger: DispatchableDatabaseEventTrigger<LogicFunctionTriggerTarget> =
    {
      ...buildTriggerBase({ logicFunctionId, application, retryLimit }),
      type: 'DATABASE_EVENT',
      settings: { objectMetadataId: 'company-id', action: 'updated' },
    };

  return { trigger, application, events: buildEvents(eventCount) };
};

const buildCronTrigger = (
  retryLimit?: number | null,
): DispatchableCronTrigger<LogicFunctionTriggerTarget> => ({
  ...buildTriggerBase({
    logicFunctionId: 'function-1',
    application: FIRST_APPLICATION,
    retryLimit,
  }),
  type: 'CRON',
  settings: { pattern: '0 9 * * 1' },
});

const buildAppEventTrigger = ({
  logicFunctionId,
  application = FIRST_APPLICATION,
  retryLimit,
}: {
  logicFunctionId: string;
  application?: FlatApplication;
  retryLimit?: number | null;
}): DispatchableAppEventTrigger<LogicFunctionTriggerTarget> => ({
  ...buildTriggerBase({ logicFunctionId, application, retryLimit }),
  type: 'APP_EVENT',
  settings: { eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER },
});

const WORKSPACE_EVENT_BATCH: WorkspaceEventBatch<ObjectRecordEvent> = {
  name: 'company.updated',
  workspaceId: WORKSPACE_ID,
  objectMetadata: getFlatObjectMetadataMock({
    universalIdentifier: 'company-uuid',
    nameSingular: 'company',
  }),
  events: [],
};

const buildThrottlerException = () =>
  new ThrottlerException(
    'Application job enqueue limit reached',
    ThrottlerExceptionCode.LIMIT_REACHED,
  );

const buildMessageQueueException = () =>
  new MessageQueueException(
    'Queue memory limit reached',
    MessageQueueExceptionCode.JOB_QUEUE_MEMORY_LIMIT_REACHED,
    { requestedBytes: 10, availableBytes: 0, refusedGroupKeys: [] },
  );

describe('LogicFunctionTriggerTargetService', () => {
  const claims = new Set<string>();
  let messageQueueService: { bulkAdd: jest.Mock };
  let throttler: { throttleOrThrow: jest.Mock };
  let recorder: { record: jest.Mock };
  let getOrRecompute: jest.Mock;
  let areTriggerRowsReady: jest.Mock;
  let query: jest.Mock;
  let service: LogicFunctionTriggerTargetService;

  const getEnqueuedJobIds = () =>
    messageQueueService.bulkAdd.mock.calls.flatMap(([, jobs]) =>
      jobs.map(({ jobId }: { jobId?: string }) => jobId),
    );

  beforeEach(async () => {
    claims.clear();
    messageQueueService = { bulkAdd: jest.fn().mockResolvedValue(undefined) };
    throttler = { throttleOrThrow: jest.fn().mockResolvedValue(undefined) };
    recorder = { record: jest.fn() };
    getOrRecompute = jest.fn();
    areTriggerRowsReady = jest.fn().mockResolvedValue(true);
    query = jest.fn();

    const cacheStorage = {
      setIfAbsent: jest.fn(async (key: string) => {
        if (claims.has(key)) {
          return false;
        }

        claims.add(key);

        return true;
      }),
      del: jest.fn(async (key: string) => {
        claims.delete(key);
      }),
    };

    const module = await Test.createTestingModule({
      providers: [
        LogicFunctionTriggerTargetService,
        {
          provide: getQueueToken(MessageQueue.logicFunctionQueue),
          useValue: messageQueueService,
        },
        {
          provide: WorkspaceCacheService,
          useValue: { getOrRecompute },
        },
        {
          provide: ApplicationJobEnqueueThrottlerService,
          useValue: throttler,
        },
        {
          provide: ApplicationRepeatedEventRecorderService,
          useValue: recorder,
        },
        {
          provide: CacheStorageNamespace.EngineWorkspace,
          useValue: cacheStorage,
        },
        {
          provide: TriggerRowsReadinessService,
          useValue: { areTriggerRowsReady },
        },
        { provide: getDataSourceToken(), useValue: { query } },
      ],
    }).compile();

    service = module.get(LogicFunctionTriggerTargetService);
  });

  describe('isApplicationReady', () => {
    it('should only run the triggers of an application that has a registration', () => {
      expect(service.isApplicationReady?.(FIRST_APPLICATION)).toBe(true);
      expect(
        service.isApplicationReady?.(
          buildApplication('local-application', {
            applicationRegistrationId: null,
          }),
        ),
      ).toBe(false);
    });
  });

  describe('findTriggers', () => {
    it('should read the trigger rows of the logic functions', async () => {
      getOrRecompute.mockResolvedValue({
        flatTriggerMaps: {
          byUniversalIdentifier: {
            'trigger-universal-identifier': {
              universalIdentifier: 'trigger-universal-identifier',
              applicationId: FIRST_APPLICATION.id,
              type: 'CRON',
              settings: { pattern: '0 9 * * 1' },
              isActive: true,
              logicFunctionId: 'function-1',
            },
          },
        },
        flatLogicFunctionMaps: {
          byUniversalIdentifier: {
            'function-1-universal-identifier': {
              id: 'function-1',
              universalIdentifier: 'function-1-universal-identifier',
              retryLimit: null,
              deletedAt: null,
            },
          },
          universalIdentifierById: {
            'function-1': 'function-1-universal-identifier',
          },
        },
      });

      await expect(service.findTriggers(WORKSPACE_ID)).resolves.toEqual([
        {
          universalIdentifier: 'trigger-universal-identifier',
          applicationId: FIRST_APPLICATION.id,
          target: {
            type: 'LOGIC_FUNCTION',
            logicFunctionId: 'function-1',
            logicFunctionUniversalIdentifier: 'function-1-universal-identifier',
            retryLimit: null,
          },
          type: 'CRON',
          settings: { pattern: '0 9 * * 1' },
        },
      ]);
      expect(getOrRecompute).toHaveBeenCalledWith(WORKSPACE_ID, [
        'flatTriggerMaps',
        'flatLogicFunctionMaps',
      ]);
      expect(areTriggerRowsReady).toHaveBeenCalledWith('LOGIC_FUNCTION');
    });

    it('should read the settings stored on the logic functions until their trigger rows are ready', async () => {
      areTriggerRowsReady.mockResolvedValue(false);
      getOrRecompute.mockResolvedValue({
        flatLogicFunctionMaps: {
          byUniversalIdentifier: {
            'function-1-universal-identifier': {
              id: 'function-1',
              universalIdentifier: 'function-1-universal-identifier',
              applicationId: FIRST_APPLICATION.id,
              retryLimit: null,
              deletedAt: null,
              cronTriggerSettings: null,
              databaseEventTriggerSettings: {
                eventName: 'company.updated',
                updatedFields: ['name'],
              },
              appEventTriggerSettings: null,
            },
          },
        },
      });

      await expect(service.findTriggers(WORKSPACE_ID)).resolves.toEqual([
        {
          universalIdentifier: 'function-1-universal-identifier',
          applicationId: FIRST_APPLICATION.id,
          target: {
            type: 'LOGIC_FUNCTION',
            logicFunctionId: 'function-1',
            logicFunctionUniversalIdentifier: 'function-1-universal-identifier',
            retryLimit: null,
          },
          type: 'DATABASE_EVENT',
          settings: { eventName: 'company.updated', updatedFields: ['name'] },
        },
      ]);
      expect(getOrRecompute).toHaveBeenCalledWith(WORKSPACE_ID, [
        'flatLogicFunctionMaps',
      ]);
    });
  });

  describe('findWorkspaceIdsHavingCronTriggersOutsideTriggerRows', () => {
    it('should name no workspace once the trigger rows are ready', async () => {
      await expect(
        service.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows(),
      ).resolves.toEqual([]);
      expect(query).not.toHaveBeenCalled();
    });

    it('should name the workspaces whose logic functions store a cron trigger until the trigger rows are ready', async () => {
      areTriggerRowsReady.mockResolvedValue(false);
      query.mockResolvedValue([{ id: 'workspace-1' }, { id: 'workspace-2' }]);

      await expect(
        service.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows(),
      ).resolves.toEqual(['workspace-1', 'workspace-2']);
    });
  });

  describe('record events', () => {
    const enqueueRecordEventRuns = (
      matches: TriggerRecordEventMatch<LogicFunctionTriggerTarget>[],
    ) =>
      service.enqueueRecordEventRuns({
        workspaceEventBatch: WORKSPACE_EVENT_BATCH,
        matches,
        dispatchId: 'dispatch-1',
      });

    it('should admit and enqueue the jobs of each application together', async () => {
      await enqueueRecordEventRuns([
        buildMatch({ logicFunctionId: 'function-1', eventCount: 2 }),
        buildMatch({
          logicFunctionId: 'function-2',
          application: SECOND_APPLICATION,
        }),
        buildMatch({ logicFunctionId: 'function-3' }),
      ]);

      expect(throttler.throttleOrThrow.mock.calls).toEqual([
        [
          {
            applicationId: FIRST_APPLICATION.id,
            applicationRegistrationId: 'first-application-registration',
            jobCount: 3,
          },
        ],
        [
          {
            applicationId: SECOND_APPLICATION.id,
            applicationRegistrationId: 'second-application-registration',
            jobCount: 1,
          },
        ],
      ]);
      expect(messageQueueService.bulkAdd).toHaveBeenCalledTimes(2);
      expect(messageQueueService.bulkAdd).toHaveBeenNthCalledWith(
        1,
        'LogicFunctionTriggerJob',
        [
          expect.objectContaining({
            jobId: 'dispatch-1.function-1.0',
            workspaceId: WORKSPACE_ID,
            applicationUniversalIdentifier:
              FIRST_APPLICATION.universalIdentifier,
            data: expect.objectContaining({
              logicFunctionId: 'function-1',
              workspaceId: WORKSPACE_ID,
              applicationUniversalIdentifier:
                FIRST_APPLICATION.universalIdentifier,
              payload: expect.objectContaining({
                name: 'company.updated',
                recordId: 'record-1',
              }),
            }),
          }),
          expect.objectContaining({ jobId: 'dispatch-1.function-1.1' }),
          expect.objectContaining({ jobId: 'dispatch-1.function-3.0' }),
        ],
        { ...QUEUE_SETTINGS, retryLimit: 3 },
      );
      expect(messageQueueService.bulkAdd).toHaveBeenNthCalledWith(
        2,
        'LogicFunctionTriggerJob',
        [
          expect.objectContaining({
            jobId: 'dispatch-1.function-2.0',
            applicationUniversalIdentifier:
              SECOND_APPLICATION.universalIdentifier,
          }),
        ],
        { ...QUEUE_SETTINGS, retryLimit: 3 },
      );
    });

    it('should leave job ids to the queue when the dispatch has no id', async () => {
      await service.enqueueRecordEventRuns({
        workspaceEventBatch: WORKSPACE_EVENT_BATCH,
        matches: [buildMatch({ logicFunctionId: 'function-1' })],
        dispatchId: undefined,
      });

      expect(getEnqueuedJobIds()).toEqual([undefined]);
    });

    it('should enqueue the jobs once per retry limit, three retries by default', async () => {
      await enqueueRecordEventRuns([
        buildMatch({ logicFunctionId: 'function-1' }),
        buildMatch({ logicFunctionId: 'function-2', retryLimit: 5 }),
        buildMatch({ logicFunctionId: 'function-3', retryLimit: null }),
      ]);

      expect(
        messageQueueService.bulkAdd.mock.calls.map(([, jobs, settings]) => ({
          retryLimit: settings.retryLimit,
          jobIds: jobs.map(({ jobId }: { jobId: string }) => jobId),
        })),
      ).toEqual([
        {
          retryLimit: 3,
          jobIds: ['dispatch-1.function-1.0', 'dispatch-1.function-3.0'],
        },
        { retryLimit: 5, jobIds: ['dispatch-1.function-2.0'] },
      ]);
    });

    it('should record a throttled application and still enqueue the next one', async () => {
      throttler.throttleOrThrow.mockRejectedValueOnce(
        buildThrottlerException(),
      );

      await enqueueRecordEventRuns([
        buildMatch({ logicFunctionId: 'function-1', eventCount: 2 }),
        buildMatch({
          logicFunctionId: 'function-2',
          application: SECOND_APPLICATION,
        }),
      ]);

      expect(recorder.record).toHaveBeenCalledTimes(1);
      expect(recorder.record).toHaveBeenCalledWith({
        entry: expect.objectContaining({
          workspaceId: WORKSPACE_ID,
          applicationId: FIRST_APPLICATION.id,
          errorCode: ThrottlerExceptionCode.LIMIT_REACHED,
        }),
        occurrenceCount: 2,
      });
      expect(getEnqueuedJobIds()).toEqual(['dispatch-1.function-2.0']);
    });

    it('should record a refusal of the queue and still enqueue the next application', async () => {
      messageQueueService.bulkAdd.mockRejectedValueOnce(
        buildMessageQueueException(),
      );

      await enqueueRecordEventRuns([
        buildMatch({ logicFunctionId: 'function-1' }),
        buildMatch({
          logicFunctionId: 'function-2',
          application: SECOND_APPLICATION,
        }),
      ]);

      expect(recorder.record).toHaveBeenCalledTimes(1);
      expect(recorder.record).toHaveBeenCalledWith({
        entry: expect.objectContaining({
          applicationId: FIRST_APPLICATION.id,
          errorCode: MessageQueueExceptionCode.JOB_QUEUE_MEMORY_LIMIT_REACHED,
        }),
        occurrenceCount: 1,
      });
      expect(messageQueueService.bulkAdd).toHaveBeenCalledTimes(2);
    });

    it('should fail on an error that is not a refusal', async () => {
      messageQueueService.bulkAdd.mockRejectedValueOnce(
        new Error('Redis unavailable'),
      );

      await expect(
        enqueueRecordEventRuns([
          buildMatch({ logicFunctionId: 'function-1' }),
          buildMatch({
            logicFunctionId: 'function-2',
            application: SECOND_APPLICATION,
          }),
        ]),
      ).rejects.toThrow('Redis unavailable');

      expect(recorder.record).not.toHaveBeenCalled();
    });
  });

  describe('cron', () => {
    const enqueueCronRun = (retryLimit?: number | null) =>
      service.enqueueCronRun({
        trigger: buildCronTrigger(retryLimit),
        application: FIRST_APPLICATION,
        workspaceId: WORKSPACE_ID,
        firedAt: new Date('2026-11-30T09:00:00.000Z'),
      });

    it('should spread ticks on the identifier of the logic function', () => {
      expect(service.getCronSpreadIdentifier(buildCronTrigger())).toBe(
        'function-1-function-universal-identifier',
      );
    });

    it('should deduplicate ticks per logic function', async () => {
      await expect(
        service.resolveCronDeduplicationKey({
          workspaceId: WORKSPACE_ID,
          trigger: buildCronTrigger(),
        }),
      ).resolves.toBe(`logic-function-cron:${WORKSPACE_ID}:function-1`);
    });

    it('should enqueue one run with an empty payload, retried ten times by default', async () => {
      await enqueueCronRun();

      expect(throttler.throttleOrThrow).toHaveBeenCalledWith({
        applicationId: FIRST_APPLICATION.id,
        applicationRegistrationId: 'first-application-registration',
        jobCount: 1,
      });
      expect(messageQueueService.bulkAdd).toHaveBeenCalledTimes(1);
      expect(messageQueueService.bulkAdd).toHaveBeenCalledWith(
        'LogicFunctionTriggerJob',
        [
          {
            data: {
              logicFunctionId: 'function-1',
              workspaceId: WORKSPACE_ID,
              applicationUniversalIdentifier:
                FIRST_APPLICATION.universalIdentifier,
              payload: {},
            },
            jobId: undefined,
            workspaceId: WORKSPACE_ID,
            applicationUniversalIdentifier:
              FIRST_APPLICATION.universalIdentifier,
          },
        ],
        { ...QUEUE_SETTINGS, retryLimit: 10 },
      );
    });

    it('should retry as many times as the logic function asks', async () => {
      await enqueueCronRun(2);

      expect(messageQueueService.bulkAdd).toHaveBeenCalledWith(
        'LogicFunctionTriggerJob',
        expect.any(Array),
        { ...QUEUE_SETTINGS, retryLimit: 2 },
      );
    });

    it('should record a throttled run and skip it', async () => {
      throttler.throttleOrThrow.mockRejectedValueOnce(
        buildThrottlerException(),
      );

      await enqueueCronRun();

      expect(recorder.record).toHaveBeenCalledWith({
        entry: expect.objectContaining({
          applicationId: FIRST_APPLICATION.id,
          errorCode: ThrottlerExceptionCode.LIMIT_REACHED,
        }),
        occurrenceCount: 1,
      });
      expect(messageQueueService.bulkAdd).not.toHaveBeenCalled();
    });

    it('should record a run the queue refuses without failing the tick', async () => {
      messageQueueService.bulkAdd.mockRejectedValueOnce(
        buildMessageQueueException(),
      );

      await enqueueCronRun();

      expect(recorder.record).toHaveBeenCalledWith({
        entry: expect.objectContaining({
          applicationId: FIRST_APPLICATION.id,
          errorCode: MessageQueueExceptionCode.JOB_QUEUE_MEMORY_LIMIT_REACHED,
        }),
        occurrenceCount: 1,
      });
    });

    it('should fail on an error that is not a refusal', async () => {
      messageQueueService.bulkAdd.mockRejectedValueOnce(
        new Error('Redis unavailable'),
      );

      await expect(enqueueCronRun()).rejects.toThrow('Redis unavailable');
    });
  });

  describe('app events', () => {
    const enqueueAppEventRuns = (
      triggers: DispatchableAppEventTrigger<LogicFunctionTriggerTarget>[] = [
        buildAppEventTrigger({ logicFunctionId: 'function-1' }),
        buildAppEventTrigger({ logicFunctionId: 'function-2', retryLimit: 5 }),
      ],
    ) =>
      service.enqueueAppEventRuns({
        workspaceId: WORKSPACE_ID,
        emittingApplicationId: FIRST_APPLICATION.id,
        eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
        occurrence: OCCURRENCE,
        triggers: triggers.map((trigger) => ({
          trigger,
          application: FIRST_APPLICATION,
        })),
      });

    it('should only listen to the events its own application emits', () => {
      const isListening = (application: FlatApplication) =>
        service.isListeningToAppEventEmitter({
          trigger: buildAppEventTrigger({
            logicFunctionId: 'function-1',
            application,
          }),
          emittingApplicationId: FIRST_APPLICATION.id,
          connectedAccountId: undefined,
        });

      expect(isListening(FIRST_APPLICATION)).toBe(true);
      expect(isListening(SECOND_APPLICATION)).toBe(false);
    });

    it('should enqueue each listening logic function with the occurrence, under an id of the occurrence', async () => {
      await enqueueAppEventRuns();

      expect(throttler.throttleOrThrow).toHaveBeenCalledTimes(1);
      expect(throttler.throttleOrThrow).toHaveBeenCalledWith({
        applicationId: FIRST_APPLICATION.id,
        applicationRegistrationId: 'first-application-registration',
        jobCount: 2,
      });
      expect(messageQueueService.bulkAdd.mock.calls).toEqual([
        [
          'LogicFunctionTriggerJob',
          [
            {
              data: {
                logicFunctionId: 'function-1',
                workspaceId: WORKSPACE_ID,
                applicationUniversalIdentifier:
                  FIRST_APPLICATION.universalIdentifier,
                payload: OCCURRENCE,
              },
              jobId: 'appEvent.occurrence-id.function-1',
              workspaceId: WORKSPACE_ID,
              applicationUniversalIdentifier:
                FIRST_APPLICATION.universalIdentifier,
            },
          ],
          { ...QUEUE_SETTINGS, retryLimit: 3 },
        ],
        [
          'LogicFunctionTriggerJob',
          [
            expect.objectContaining({
              jobId: 'appEvent.occurrence-id.function-2',
            }),
          ],
          { ...QUEUE_SETTINGS, retryLimit: 5 },
        ],
      ]);
    });

    it('should enqueue a retried occurrence once', async () => {
      await enqueueAppEventRuns();
      await enqueueAppEventRuns();

      expect(throttler.throttleOrThrow).toHaveBeenCalledTimes(1);
      expect(getEnqueuedJobIds()).toEqual([
        'appEvent.occurrence-id.function-1',
        'appEvent.occurrence-id.function-2',
      ]);
    });

    it('should record and report a throttled occurrence, and let a retry enqueue it', async () => {
      throttler.throttleOrThrow.mockRejectedValueOnce(
        buildThrottlerException(),
      );

      await expect(enqueueAppEventRuns()).rejects.toBeInstanceOf(
        ThrottlerException,
      );

      expect(recorder.record).toHaveBeenCalledWith({
        entry: expect.objectContaining({
          applicationId: FIRST_APPLICATION.id,
          errorCode: ThrottlerExceptionCode.LIMIT_REACHED,
        }),
        occurrenceCount: 2,
      });
      expect(messageQueueService.bulkAdd).not.toHaveBeenCalled();

      await enqueueAppEventRuns();

      expect(getEnqueuedJobIds()).toHaveLength(2);
    });

    it('should record and report an occurrence the queue refuses, and let a retry enqueue it', async () => {
      messageQueueService.bulkAdd.mockRejectedValueOnce(
        buildMessageQueueException(),
      );

      await expect(
        enqueueAppEventRuns([
          buildAppEventTrigger({ logicFunctionId: 'function-1' }),
        ]),
      ).rejects.toBeInstanceOf(MessageQueueException);

      expect(recorder.record).toHaveBeenCalledWith({
        entry: expect.objectContaining({
          applicationId: FIRST_APPLICATION.id,
          errorCode: MessageQueueExceptionCode.JOB_QUEUE_MEMORY_LIMIT_REACHED,
        }),
        occurrenceCount: 1,
      });

      await enqueueAppEventRuns([
        buildAppEventTrigger({ logicFunctionId: 'function-1' }),
      ]);

      expect(messageQueueService.bulkAdd).toHaveBeenCalledTimes(2);
    });
  });
});
