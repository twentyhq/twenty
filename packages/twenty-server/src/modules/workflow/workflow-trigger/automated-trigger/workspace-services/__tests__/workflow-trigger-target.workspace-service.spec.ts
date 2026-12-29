import { type Provider } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { type EventOccurrence } from 'twenty-shared/application';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import {
  MessageQueueException,
  MessageQueueExceptionCode,
} from 'src/engine/core-modules/message-queue/message-queue.exception';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import {
  type DispatchableAppEventTrigger,
  type DispatchableCronTrigger,
  type DispatchableDatabaseEventTrigger,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { AutomatedTriggerType } from 'src/engine/core-modules/workflow/enums/automated-trigger-type.enum';
import { CoreWorkflowTriggerService } from 'src/engine/core-modules/workflow/services/core-workflow-trigger.service';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { WorkflowRecordEventRelationEnricherWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-record-event-relation-enricher.workspace-service';
import { WorkflowTriggerTargetWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-trigger-target.workspace-service';
import { CoreWorkflowRunnerService } from 'src/modules/workflow/workflow-runner/services/core-workflow-runner.service';
import { WorkflowTriggerJob } from 'src/modules/workflow/workflow-trigger/jobs/workflow-trigger.job';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

const WORKSPACE_ID = 'workspace-id';
const STANDARD_APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CUSTOM_APPLICATION_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const INSTALLED_APPLICATION_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const EVENT_UNIVERSAL_IDENTIFIER = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

const buildApplication = (
  id: string,
  overrides: Partial<FlatApplication> = {},
): FlatApplication =>
  ({
    id,
    universalIdentifier: `${id}-universal-identifier`,
    version: '1.0.0',
    ...overrides,
  }) as FlatApplication;

const STANDARD_APPLICATION = buildApplication(STANDARD_APPLICATION_ID);
const CUSTOM_APPLICATION = buildApplication(CUSTOM_APPLICATION_ID);
const INSTALLED_APPLICATION = buildApplication(INSTALLED_APPLICATION_ID);

const buildTarget = (workflowId = 'workflow-id'): WorkflowTriggerTarget => ({
  type: 'WORKFLOW',
  workflowId,
  coreWorkflowVersionId: `${workflowId}-version-id`,
});

const buildDatabaseEventTrigger = ({
  workflowId = 'workflow-id',
  applicationId = STANDARD_APPLICATION_ID,
}: {
  workflowId?: string;
  applicationId?: string;
} = {}): DispatchableDatabaseEventTrigger<WorkflowTriggerTarget> => ({
  universalIdentifier: workflowId,
  applicationId,
  target: buildTarget(workflowId),
  type: 'DATABASE_EVENT',
  settings: { objectMetadataId: 'person-id', action: 'created' },
});

const buildCronTrigger = (
  workflowId = 'workflow-id',
): DispatchableCronTrigger<WorkflowTriggerTarget> => ({
  universalIdentifier: workflowId,
  applicationId: STANDARD_APPLICATION_ID,
  target: buildTarget(workflowId),
  type: 'CRON',
  settings: { pattern: '* * * * *' },
});

const buildAppEventTrigger = ({
  workflowId = 'workflow-id',
  applicationId = INSTALLED_APPLICATION_ID,
  connectedAccountId,
}: {
  workflowId?: string;
  applicationId?: string;
  connectedAccountId?: string;
} = {}): DispatchableAppEventTrigger<WorkflowTriggerTarget> => ({
  universalIdentifier: workflowId,
  applicationId,
  target: buildTarget(workflowId),
  type: 'APP_EVENT',
  settings: {
    eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
    connectedAccountId,
  },
});

const buildRecordEvent = (
  recordId: string,
  company?: { id: string },
): ObjectRecordEvent =>
  ({
    recordId,
    properties: { after: { id: recordId, company } },
  }) as ObjectRecordEvent;

const RAW_EVENTS = [buildRecordEvent('alice-id'), buildRecordEvent('bob-id')];
const ENRICHED_EVENTS = [
  buildRecordEvent('alice-id', { id: 'company-id' }),
  buildRecordEvent('bob-id', { id: 'company-id' }),
];

const WORKSPACE_EVENT_BATCH: WorkspaceEventBatch<ObjectRecordEvent> = {
  name: 'person.created',
  workspaceId: WORKSPACE_ID,
  objectMetadata: { nameSingular: 'person' } as FlatObjectMetadata,
  events: RAW_EVENTS,
};

const OCCURRENCE: EventOccurrence = {
  id: 'occurrence-id',
  type: 'messageAdded',
  occurredAt: '2026-11-30T10:00:00.000Z',
  properties: { text: 'Hello' },
};

describe('WorkflowTriggerTargetWorkspaceService', () => {
  const claims = new Set<string>();
  let getOrRecompute: jest.Mock;
  let enqueueTriggerOrFailRun: jest.Mock;
  let enqueueTriggersOrFailRuns: jest.Mock;
  let enrich: jest.Mock;
  let findCoreWorkflowByIdOrWorkspaceWorkflowId: jest.Mock;
  let findCoreWorkflowById: jest.Mock;
  let getWorkspace: jest.Mock;
  let areTriggerRowsReady: jest.Mock;
  let findWorkspaceIdsHavingActiveCronTrigger: jest.Mock;
  let service: WorkflowTriggerTargetWorkspaceService;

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

  const buildService = async (
    workflowTriggerDispatchProviders: Provider[],
  ): Promise<WorkflowTriggerTargetWorkspaceService> => {
    const module = await Test.createTestingModule({
      providers: [
        WorkflowTriggerTargetWorkspaceService,
        ...workflowTriggerDispatchProviders,
        { provide: WorkspaceCacheService, useValue: { getOrRecompute } },
        {
          provide: WorkflowRecordEventRelationEnricherWorkspaceService,
          useValue: { enrich },
        },
        {
          provide: CoreWorkflowTriggerService,
          useValue: {
            findCoreWorkflowByIdOrWorkspaceWorkflowId,
            findCoreWorkflowById,
            findWorkspaceIdsHavingActiveCronTrigger,
          },
        },
        {
          provide: ApplicationService,
          useValue: {
            findWorkspaceTwentyStandardAndCustomApplicationOrThrow: jest
              .fn()
              .mockResolvedValue({
                twentyStandardFlatApplication: STANDARD_APPLICATION,
                workspaceCustomFlatApplication: CUSTOM_APPLICATION,
              }),
          },
        },
        { provide: CoreEntityCacheService, useValue: { get: getWorkspace } },
        {
          provide: CacheStorageNamespace.EngineWorkspace,
          useValue: cacheStorage,
        },
        {
          provide: TriggerRowsReadinessService,
          useValue: { areTriggerRowsReady },
        },
      ],
    }).compile();

    return module.get(WorkflowTriggerTargetWorkspaceService);
  };

  beforeEach(async () => {
    claims.clear();
    getOrRecompute = jest.fn();
    areTriggerRowsReady = jest.fn().mockResolvedValue(true);
    findWorkspaceIdsHavingActiveCronTrigger = jest.fn();
    enqueueTriggerOrFailRun = jest.fn().mockResolvedValue(true);
    enqueueTriggersOrFailRuns = jest.fn().mockResolvedValue(undefined);
    enrich = jest.fn().mockResolvedValue({
      ...WORKSPACE_EVENT_BATCH,
      events: ENRICHED_EVENTS,
    });
    findCoreWorkflowByIdOrWorkspaceWorkflowId = jest
      .fn()
      .mockResolvedValue(null);
    findCoreWorkflowById = jest.fn();
    getWorkspace = jest.fn().mockResolvedValue({ id: WORKSPACE_ID });

    service = await buildService([
      {
        provide: WorkflowTriggerDispatchWorkspaceService,
        useValue: { enqueueTriggerOrFailRun, enqueueTriggersOrFailRuns },
      },
    ]);
  });

  it('should target workflows', () => {
    expect(service.type).toBe('WORKFLOW');
  });

  describe('isApplicationReady', () => {
    it('should be ready once the application has a version', () => {
      expect(service.isApplicationReady?.(STANDARD_APPLICATION)).toBe(true);
    });

    it('should not be ready while the application is still installing', () => {
      expect(
        service.isApplicationReady?.(
          buildApplication(INSTALLED_APPLICATION_ID, { version: null }),
        ),
      ).toBe(false);
    });
  });

  describe('findTriggers', () => {
    it('should return the trigger rows of the workflows with an active version', async () => {
      getOrRecompute.mockResolvedValue({
        flatTriggerMaps: {
          byUniversalIdentifier: {
            'trigger-universal-identifier': {
              universalIdentifier: 'trigger-universal-identifier',
              applicationId: STANDARD_APPLICATION_ID,
              type: 'CRON',
              settings: { pattern: '* * * * *' },
              isActive: true,
              workflowId: 'workflow-id',
            },
          },
        },
        flatWorkflowMaps: {
          byUniversalIdentifier: {
            'workflow-universal-identifier': { id: 'workflow-id' },
          },
          universalIdentifierById: {
            'workflow-id': 'workflow-universal-identifier',
          },
        },
        coreWorkflowVersionsByCoreWorkflowId: {
          'workflow-id': {
            flatWorkflowVersionsInCreationOrder: [
              {
                id: 'workflow-id-version-id',
                coreWorkflowId: 'workflow-id',
                status: WorkflowVersionStatus.ACTIVE,
              },
            ],
            statuses: [],
          },
        },
      });

      await expect(service.findTriggers(WORKSPACE_ID)).resolves.toEqual([
        {
          ...buildCronTrigger(),
          universalIdentifier: 'trigger-universal-identifier',
        },
      ]);
      expect(getOrRecompute).toHaveBeenCalledWith(WORKSPACE_ID, [
        'flatTriggerMaps',
        'flatWorkflowMaps',
        'coreWorkflowVersionsByCoreWorkflowId',
      ]);
      expect(areTriggerRowsReady).toHaveBeenCalledWith('WORKFLOW');
    });

    it('should read the triggers of the active versions, with their step filter, until the trigger rows are ready', async () => {
      const filter = { stepFilterGroups: [], stepFilters: [] };

      areTriggerRowsReady.mockResolvedValue(false);
      getOrRecompute.mockResolvedValue({
        workflowAutomatedTriggerMaps: {
          byWorkflowId: {
            'workflow-id': {
              workflowId: 'workflow-id',
              coreWorkflowVersionId: 'workflow-id-version-id',
              applicationId: STANDARD_APPLICATION_ID,
              type: AutomatedTriggerType.DATABASE_EVENT,
              settings: { eventName: '*.created', filter },
            },
          },
        },
        flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
        flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
      });

      await expect(service.findTriggers(WORKSPACE_ID)).resolves.toEqual([
        {
          universalIdentifier: 'workflow-id',
          applicationId: STANDARD_APPLICATION_ID,
          target: buildTarget(),
          type: 'DATABASE_EVENT',
          settings: { action: 'created', filter },
        },
      ]);
      expect(getOrRecompute).toHaveBeenCalledWith(WORKSPACE_ID, [
        'workflowAutomatedTriggerMaps',
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);
    });
  });

  describe('findWorkspaceIdsHavingCronTriggersOutsideTriggerRows', () => {
    it('should name no workspace once the trigger rows are ready', async () => {
      await expect(
        service.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows(),
      ).resolves.toEqual([]);
      expect(findWorkspaceIdsHavingActiveCronTrigger).not.toHaveBeenCalled();
    });

    it('should name the workspaces having an active version triggered by a cron until the trigger rows are ready', async () => {
      areTriggerRowsReady.mockResolvedValue(false);
      findWorkspaceIdsHavingActiveCronTrigger.mockResolvedValue([WORKSPACE_ID]);

      await expect(
        service.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows(),
      ).resolves.toEqual([WORKSPACE_ID]);
    });
  });

  describe('prepareRecordEventBatch', () => {
    const prepareRecordEventBatch = (applications: FlatApplication[]) =>
      service.prepareRecordEventBatch?.({
        workspaceEventBatch: WORKSPACE_EVENT_BATCH,
        triggers: applications.map((application) => ({
          trigger: buildDatabaseEventTrigger({
            applicationId: application.id,
          }),
          application,
        })),
      });

    const buildTriggerOf = (application: FlatApplication) => ({
      trigger: buildDatabaseEventTrigger({ applicationId: application.id }),
      application,
    });

    it.each([
      ['standard', STANDARD_APPLICATION],
      ['custom', CUSTOM_APPLICATION],
    ])(
      'should give the %s application events enriched with their relations',
      async (_applicationName, application) => {
        const getPreparedEvents = await prepareRecordEventBatch([
          application,
          INSTALLED_APPLICATION,
        ]);

        expect(enrich).toHaveBeenCalledTimes(1);
        expect(enrich).toHaveBeenCalledWith(WORKSPACE_EVENT_BATCH);
        expect(getPreparedEvents?.(buildTriggerOf(application))).toBe(
          ENRICHED_EVENTS,
        );
        expect(getPreparedEvents?.(buildTriggerOf(INSTALLED_APPLICATION))).toBe(
          RAW_EVENTS,
        );
      },
    );

    it('should not enrich the events when no trigger reads relations', async () => {
      const getPreparedEvents = await prepareRecordEventBatch([
        INSTALLED_APPLICATION,
      ]);

      expect(enrich).not.toHaveBeenCalled();
      expect(getPreparedEvents?.(buildTriggerOf(INSTALLED_APPLICATION))).toBe(
        RAW_EVENTS,
      );
    });

    it('should give no events when the workspace is unknown', async () => {
      getWorkspace.mockResolvedValue(undefined);

      const getPreparedEvents = await prepareRecordEventBatch([
        STANDARD_APPLICATION,
      ]);

      expect(getWorkspace).toHaveBeenCalledWith(
        'workspaceEntity',
        WORKSPACE_ID,
      );
      expect(enrich).not.toHaveBeenCalled();
      expect(getPreparedEvents?.(buildTriggerOf(STANDARD_APPLICATION))).toEqual(
        [],
      );
    });
  });

  describe('enqueueRecordEventRuns', () => {
    it('should enqueue one run per event, scoped to the application of its workflow', async () => {
      const [aliceEvent, bobEvent] = RAW_EVENTS;

      await service.enqueueRecordEventRuns({
        workspaceEventBatch: WORKSPACE_EVENT_BATCH,
        matches: [
          {
            trigger: buildDatabaseEventTrigger(),
            application: STANDARD_APPLICATION,
            events: [aliceEvent, bobEvent],
          },
          {
            trigger: buildDatabaseEventTrigger({
              workflowId: 'other-workflow-id',
              applicationId: INSTALLED_APPLICATION_ID,
            }),
            application: INSTALLED_APPLICATION,
            events: [bobEvent],
          },
        ],
        dispatchId: 'dispatch-id',
      });

      const standardJobScope = {
        workspaceId: WORKSPACE_ID,
        applicationUniversalIdentifier:
          STANDARD_APPLICATION.universalIdentifier,
      };
      const standardJobData = {
        workspaceId: WORKSPACE_ID,
        workflowId: 'workflow-id',
        coreWorkflowVersionId: 'workflow-id-version-id',
      };

      expect(enqueueTriggersOrFailRuns).toHaveBeenCalledTimes(1);
      expect(enqueueTriggersOrFailRuns).toHaveBeenCalledWith({
        jobs: [
          {
            jobData: { ...standardJobData, payload: aliceEvent },
            jobScope: standardJobScope,
            jobId: 'dispatch-id.workflow-id.alice-id.0',
          },
          {
            jobData: { ...standardJobData, payload: bobEvent },
            jobScope: standardJobScope,
            jobId: 'dispatch-id.workflow-id.bob-id.0',
          },
          {
            jobData: {
              workspaceId: WORKSPACE_ID,
              workflowId: 'other-workflow-id',
              coreWorkflowVersionId: 'other-workflow-id-version-id',
              payload: bobEvent,
            },
            jobScope: {
              workspaceId: WORKSPACE_ID,
              applicationUniversalIdentifier:
                INSTALLED_APPLICATION.universalIdentifier,
            },
            jobId: 'dispatch-id.other-workflow-id.bob-id.0',
          },
        ],
        jobSettings: { retryLimit: 3, doNotCheckDuplicatesBasedOnPrefix: true },
      });
    });

    it('should let the queue name the runs of a dispatch that has no id', async () => {
      await service.enqueueRecordEventRuns({
        workspaceEventBatch: WORKSPACE_EVENT_BATCH,
        matches: [
          {
            trigger: buildDatabaseEventTrigger(),
            application: STANDARD_APPLICATION,
            events: [RAW_EVENTS[0]],
          },
        ],
        dispatchId: undefined,
      });

      expect(enqueueTriggersOrFailRuns).toHaveBeenCalledWith(
        expect.objectContaining({
          jobs: [expect.objectContaining({ jobId: undefined })],
        }),
      );
    });
  });

  describe('resolveCronDeduplicationKey', () => {
    const resolveCronDeduplicationKey = () =>
      service.resolveCronDeduplicationKey({
        workspaceId: WORKSPACE_ID,
        trigger: buildCronTrigger(),
      });

    it('should keep the lock key of a workflow that still has a workspace workflow id', async () => {
      findCoreWorkflowByIdOrWorkspaceWorkflowId.mockResolvedValue({
        id: 'workflow-id',
        workspaceWorkflowId: 'legacy-workflow-id',
      });

      await expect(resolveCronDeduplicationKey()).resolves.toBe(
        `workflow-cron:${WORKSPACE_ID}:legacy-workflow-id`,
      );
      expect(findCoreWorkflowByIdOrWorkspaceWorkflowId).toHaveBeenCalledWith({
        workspaceId: WORKSPACE_ID,
        workflowId: 'workflow-id',
      });
    });

    it.each([
      ['has no workspace workflow id', { id: 'workflow-id' }],
      ['is not found', null],
    ])(
      'should key the lock on the core workflow id when the workflow %s',
      async (_caseName, coreWorkflow) => {
        findCoreWorkflowByIdOrWorkspaceWorkflowId.mockResolvedValue(
          coreWorkflow,
        );

        await expect(resolveCronDeduplicationKey()).resolves.toBe(
          `workflow-cron:${WORKSPACE_ID}:workflow-id`,
        );
      },
    );
  });

  describe('enqueueCronRun', () => {
    it('should enqueue a run with an empty payload, scoped to the application', async () => {
      await service.enqueueCronRun({
        trigger: buildCronTrigger(),
        application: STANDARD_APPLICATION,
        workspaceId: WORKSPACE_ID,
        firedAt: new Date('2026-04-02T15:00:30.000Z'),
      });

      expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(1);
      expect(enqueueTriggerOrFailRun).toHaveBeenCalledWith({
        jobData: {
          workspaceId: WORKSPACE_ID,
          workflowId: 'workflow-id',
          coreWorkflowVersionId: 'workflow-id-version-id',
          payload: {},
        },
        jobOptions: {
          retryLimit: 3,
          workspaceId: WORKSPACE_ID,
          applicationUniversalIdentifier:
            STANDARD_APPLICATION.universalIdentifier,
        },
      });
    });
  });

  describe('enqueueAppEventRuns', () => {
    const enqueueAppEventRuns = (
      workflowIds = ['workflow-id'],
      occurrence = OCCURRENCE,
    ) =>
      service.enqueueAppEventRuns({
        workspaceId: WORKSPACE_ID,
        emittingApplicationId: INSTALLED_APPLICATION_ID,
        eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
        occurrence,
        triggers: workflowIds.map((workflowId) => ({
          trigger: buildAppEventTrigger({ workflowId }),
          application: INSTALLED_APPLICATION,
        })),
      });

    it('should start one run per workflow when the same occurrence is emitted twice', async () => {
      await enqueueAppEventRuns(['workflow-id', 'other-workflow-id']);
      await enqueueAppEventRuns(['workflow-id', 'other-workflow-id']);

      expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(2);
      expect(enqueueTriggerOrFailRun).toHaveBeenCalledWith({
        jobData: {
          workspaceId: WORKSPACE_ID,
          workflowId: 'workflow-id',
          coreWorkflowVersionId: 'workflow-id-version-id',
          payload: OCCURRENCE,
        },
        jobOptions: {
          id: 'appEvent.occurrence-id.workflow-id',
          doNotCheckDuplicatesBasedOnPrefix: true,
          retryLimit: 3,
          workspaceId: WORKSPACE_ID,
          applicationUniversalIdentifier:
            INSTALLED_APPLICATION.universalIdentifier,
        },
      });
      expect(enqueueTriggerOrFailRun).toHaveBeenCalledWith(
        expect.objectContaining({
          jobOptions: expect.objectContaining({
            id: 'appEvent.occurrence-id.other-workflow-id',
          }),
        }),
      );
    });

    it('should start a run for another occurrence of the same event', async () => {
      await enqueueAppEventRuns();
      await enqueueAppEventRuns(['workflow-id'], {
        ...OCCURRENCE,
        id: 'other-occurrence-id',
      });

      expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(2);
    });

    it('should let a retried emission through when the queue refused the run', async () => {
      enqueueTriggerOrFailRun.mockResolvedValueOnce(false);

      await enqueueAppEventRuns();
      await enqueueAppEventRuns();

      expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(2);
    });

    it('should release the claim when dispatching throws', async () => {
      enqueueTriggerOrFailRun.mockRejectedValueOnce(new Error('Redis down'));

      await expect(enqueueAppEventRuns()).rejects.toThrow('Redis down');
      await enqueueAppEventRuns();

      expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(2);
    });
  });

  describe('when the queue refuses a run', () => {
    let addJob: jest.Mock;
    let bulkAdd: jest.Mock;
    let createFailedRun: jest.Mock;
    let captureExceptions: jest.Mock;

    const enqueueCronRun = (workflowId: string) =>
      service.enqueueCronRun({
        trigger: buildCronTrigger(workflowId),
        application: STANDARD_APPLICATION,
        workspaceId: WORKSPACE_ID,
        firedAt: new Date('2026-04-02T15:00:30.000Z'),
      });

    beforeEach(async () => {
      addJob = jest.fn().mockResolvedValue(undefined);
      bulkAdd = jest.fn().mockResolvedValue(undefined);
      createFailedRun = jest.fn().mockResolvedValue(undefined);
      captureExceptions = jest.fn();
      findCoreWorkflowById.mockImplementation(
        async ({ coreWorkflowId }: { coreWorkflowId: string }) => ({
          id: coreWorkflowId,
          name: coreWorkflowId,
        }),
      );

      service = await buildService([
        WorkflowTriggerDispatchWorkspaceService,
        {
          provide: getQueueToken(MessageQueue.workflowQueue),
          useValue: { add: addJob, bulkAdd },
        },
        { provide: CoreWorkflowRunnerService, useValue: { createFailedRun } },
        { provide: ExceptionHandlerService, useValue: { captureExceptions } },
      ]);
    });

    it('should record a failed run and keep dispatching', async () => {
      addJob.mockRejectedValueOnce(
        new MessageQueueException(
          'Job memory limit reached',
          MessageQueueExceptionCode.JOB_QUEUE_MEMORY_LIMIT_REACHED,
          {
            requestedBytes: 2048,
            availableBytes: 512,
            refusedGroupKeys: [`workspace:${WORKSPACE_ID}`],
          },
        ),
      );

      await enqueueCronRun('workflow-id');
      await enqueueCronRun('other-workflow-id');

      expect(addJob).toHaveBeenCalledTimes(2);
      expect(addJob).toHaveBeenLastCalledWith(
        WorkflowTriggerJob.name,
        expect.objectContaining({ workflowId: 'other-workflow-id' }),
        expect.objectContaining({ retryLimit: 3 }),
      );
      expect(createFailedRun).toHaveBeenCalledTimes(1);
      expect(createFailedRun).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: WORKSPACE_ID,
          coreWorkflowVersionId: 'workflow-id-version-id',
          payload: {},
          error:
            'Workflow could not start: queue memory limit reached (requested: 2048 bytes, available: 512 bytes). Try again when queued jobs have finished.',
        }),
      );
      expect(captureExceptions).not.toHaveBeenCalled();
    });

    it('should keep the ids of the runs it adds one by one, so that a retried dispatch starts none twice', async () => {
      bulkAdd.mockRejectedValueOnce(
        new MessageQueueException(
          'Job memory limit reached',
          MessageQueueExceptionCode.JOB_QUEUE_MEMORY_LIMIT_REACHED,
          {
            requestedBytes: 2048,
            availableBytes: 512,
            refusedGroupKeys: [`workspace:${WORKSPACE_ID}`],
          },
        ),
      );

      await service.enqueueRecordEventRuns({
        workspaceEventBatch: WORKSPACE_EVENT_BATCH,
        matches: [
          {
            trigger: buildDatabaseEventTrigger(),
            application: STANDARD_APPLICATION,
            events: RAW_EVENTS,
          },
        ],
        dispatchId: 'dispatch-id',
      });

      const [, ...oneByOneCalls] = bulkAdd.mock.calls;

      expect(
        oneByOneCalls.map(([, jobs]) =>
          jobs.map(({ jobId }: { jobId: string }) => jobId),
        ),
      ).toEqual([
        ['dispatch-id.workflow-id.alice-id.0'],
        ['dispatch-id.workflow-id.bob-id.0'],
      ]);
      expect(addJob).not.toHaveBeenCalled();
      expect(createFailedRun).not.toHaveBeenCalled();
    });

    it('should report a failure to record the refused run', async () => {
      addJob.mockRejectedValueOnce(
        new MessageQueueException(
          'Job too large',
          MessageQueueExceptionCode.JOB_TOO_LARGE,
          { index: 0, sizeBytes: 6_000_000, maxBytes: 5_242_880 },
        ),
      );
      createFailedRun.mockRejectedValueOnce(new Error('database unavailable'));

      await enqueueCronRun('workflow-id');

      expect(captureExceptions).toHaveBeenCalledWith(
        [
          new Error(
            `Failed to record the refused trigger dispatch of workflow workflow-id in workspace ${WORKSPACE_ID} (JOB_TOO_LARGE): database unavailable`,
          ),
        ],
        { workspace: { id: WORKSPACE_ID } },
      );
    });
  });
});
