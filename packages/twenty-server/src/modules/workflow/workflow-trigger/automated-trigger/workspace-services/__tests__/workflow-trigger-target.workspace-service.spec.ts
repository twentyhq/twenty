import { type EventOccurrence } from 'twenty-shared/application';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  MessageQueueException,
  MessageQueueExceptionCode,
} from 'src/engine/core-modules/message-queue/message-queue.exception';
import {
  type DispatchableAppEventTrigger,
  type DispatchableCronTrigger,
  type DispatchableDatabaseEventTrigger,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type WorkflowTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { AutomatedTriggerType } from 'src/engine/core-modules/workflow/enums/automated-trigger-type.enum';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { WorkflowTriggerTargetWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-trigger-target.workspace-service';
import { WorkflowTriggerJob } from 'src/modules/workflow/workflow-trigger/jobs/workflow-trigger.job';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

const WORKSPACE_ID = 'workspace-id';
const STANDARD_APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CUSTOM_APPLICATION_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const INSTALLED_APPLICATION_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const EVENT_UNIVERSAL_IDENTIFIER = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const CONNECTED_ACCOUNT_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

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

  const buildService = (workflowTriggerDispatchWorkspaceService: unknown) =>
    new WorkflowTriggerTargetWorkspaceService(
      { getOrRecompute } as never,
      workflowTriggerDispatchWorkspaceService as never,
      { enrich } as never,
      {
        findCoreWorkflowByIdOrWorkspaceWorkflowId,
        findCoreWorkflowById,
      } as never,
      {
        findWorkspaceTwentyStandardAndCustomApplicationOrThrow: jest
          .fn()
          .mockResolvedValue({
            twentyStandardFlatApplication: STANDARD_APPLICATION,
            workspaceCustomFlatApplication: CUSTOM_APPLICATION,
          }),
      } as never,
      { get: getWorkspace } as never,
      cacheStorage as never,
    );

  beforeEach(() => {
    claims.clear();
    getOrRecompute = jest.fn();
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

    service = buildService({
      enqueueTriggerOrFailRun,
      enqueueTriggersOrFailRuns,
    });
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
    it('should return the automated triggers of the workspace workflows', async () => {
      getOrRecompute.mockResolvedValue({
        workflowAutomatedTriggerMaps: {
          byWorkflowId: {
            'workflow-id': {
              workflowId: 'workflow-id',
              coreWorkflowVersionId: 'workflow-id-version-id',
              applicationId: STANDARD_APPLICATION_ID,
              type: AutomatedTriggerType.CRON,
              settings: { pattern: '* * * * *' },
            },
          },
        },
        flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
        flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
      });

      await expect(service.findTriggers(WORKSPACE_ID)).resolves.toEqual([
        buildCronTrigger(),
      ]);
      expect(getOrRecompute).toHaveBeenCalledWith(WORKSPACE_ID, [
        'workflowAutomatedTriggerMaps',
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);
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
        dispatchId: undefined,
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
          },
          {
            jobData: { ...standardJobData, payload: bobEvent },
            jobScope: standardJobScope,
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
          },
        ],
        jobSettings: { retryLimit: 3 },
      });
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

  describe('isListeningToAppEventEmitter', () => {
    const isListeningToAppEventEmitter = ({
      trigger,
      connectedAccountId,
    }: {
      trigger: DispatchableAppEventTrigger<WorkflowTriggerTarget>;
      connectedAccountId?: string;
    }) =>
      service.isListeningToAppEventEmitter({
        trigger,
        emittingApplicationId: INSTALLED_APPLICATION_ID,
        connectedAccountId,
      });

    it('should listen to any application when the event has no connection', () => {
      expect(
        isListeningToAppEventEmitter({
          trigger: buildAppEventTrigger({
            applicationId: CUSTOM_APPLICATION_ID,
          }),
        }),
      ).toBe(true);
    });

    it('should listen to any connection of its own application', () => {
      expect(
        isListeningToAppEventEmitter({
          trigger: buildAppEventTrigger(),
          connectedAccountId: CONNECTED_ACCOUNT_ID,
        }),
      ).toBe(true);
    });

    it('should only listen to another application through the connection it names', () => {
      expect(
        isListeningToAppEventEmitter({
          trigger: buildAppEventTrigger({
            applicationId: CUSTOM_APPLICATION_ID,
          }),
          connectedAccountId: CONNECTED_ACCOUNT_ID,
        }),
      ).toBe(false);
      expect(
        isListeningToAppEventEmitter({
          trigger: buildAppEventTrigger({
            applicationId: CUSTOM_APPLICATION_ID,
            connectedAccountId: 'other-connected-account-id',
          }),
          connectedAccountId: CONNECTED_ACCOUNT_ID,
        }),
      ).toBe(false);
      expect(
        isListeningToAppEventEmitter({
          trigger: buildAppEventTrigger({
            applicationId: CUSTOM_APPLICATION_ID,
            connectedAccountId: CONNECTED_ACCOUNT_ID,
          }),
          connectedAccountId: CONNECTED_ACCOUNT_ID,
        }),
      ).toBe(true);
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
    let createFailedRun: jest.Mock;
    let captureExceptions: jest.Mock;

    const enqueueCronRun = (workflowId: string) =>
      service.enqueueCronRun({
        trigger: buildCronTrigger(workflowId),
        application: STANDARD_APPLICATION,
        workspaceId: WORKSPACE_ID,
        firedAt: new Date('2026-04-02T15:00:30.000Z'),
      });

    beforeEach(() => {
      addJob = jest.fn().mockResolvedValue(undefined);
      createFailedRun = jest.fn().mockResolvedValue(undefined);
      captureExceptions = jest.fn();
      findCoreWorkflowById.mockImplementation(
        async ({ coreWorkflowId }: { coreWorkflowId: string }) => ({
          id: coreWorkflowId,
          name: coreWorkflowId,
        }),
      );

      service = buildService(
        new WorkflowTriggerDispatchWorkspaceService(
          { add: addJob } as never,
          { createFailedRun } as never,
          { findCoreWorkflowById } as never,
          { captureExceptions } as never,
        ),
      );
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
