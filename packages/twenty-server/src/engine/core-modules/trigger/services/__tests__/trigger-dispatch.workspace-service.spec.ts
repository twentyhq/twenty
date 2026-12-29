import { ConversationTriggerTargetService } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/services/conversation-trigger-target.service';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { type EventOccurrence } from 'twenty-shared/application';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { type StoredExpressionTree } from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { In } from 'typeorm';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { CronTriggerDeduplicationService } from 'src/engine/core-modules/cron/services/cron-trigger-deduplication.service';
import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { LogicFunctionTriggerTargetService } from 'src/engine/core-modules/logic-function/logic-function-trigger/logic-function-trigger-target.service';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import {
  type DispatchableAppEventTrigger,
  type DispatchableCronTrigger,
  type DispatchableDatabaseEventTrigger,
  type DispatchableTrigger,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import {
  type AgentTriggerTarget,
  type LogicFunctionTriggerTarget,
  type TriggerTarget,
  type WorkflowTriggerTarget,
} from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { computeCronTriggerSpreadOffsetMs } from 'src/engine/core-modules/trigger/utils/compute-cron-trigger-spread-offset-ms.util';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AgentTriggerTargetService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-target.service';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { RecordEventPermissionsReadService } from 'src/engine/permissions/record-event-permissions-read.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { DatabaseEventTriggerConditionService } from 'src/engine/workspace-event-emitter/services/database-event-trigger-condition.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { WorkflowTriggerTargetWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-trigger-target.workspace-service';

const WORKSPACE_ID = 'workspace-id';
const OTHER_WORKSPACE_ID = 'other-workspace-id';
const SUSPENDED_WORKSPACE_ID = 'suspended-workspace-id';
const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const OTHER_APPLICATION_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const EVENT_UNIVERSAL_IDENTIFIER = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const CONNECTED_ACCOUNT_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const NOW = new Date('2026-04-02T15:00:30.000Z');

const buildApplication = (
  id: string,
  overrides: Partial<FlatApplication> = {},
): FlatApplication =>
  ({
    id,
    universalIdentifier: `${id}-universal-identifier`,
    version: '1.0.0',
    deletedAt: null,
    ...overrides,
  }) as FlatApplication;

const APPLICATION = buildApplication(APPLICATION_ID);
const OTHER_APPLICATION = buildApplication(OTHER_APPLICATION_ID);

const LOGIC_FUNCTION_TARGET: LogicFunctionTriggerTarget = {
  type: 'LOGIC_FUNCTION',
  logicFunctionId: 'logic-function-id',
  logicFunctionUniversalIdentifier: 'logic-function-universal-identifier',
  retryLimit: null,
};

const WORKFLOW_TARGET: WorkflowTriggerTarget = {
  type: 'WORKFLOW',
  workflowId: 'workflow-id',
  coreWorkflowVersionId: 'workflow-version-id',
};

const buildAgentTarget = (agentId: string): AgentTriggerTarget => ({
  type: 'AGENT',
  agentId,
  agentTriggerId: `${agentId}-trigger-id`,
});

const buildDatabaseEventTrigger = ({
  universalIdentifier = 'database-event-trigger',
  applicationId = APPLICATION_ID,
  target = LOGIC_FUNCTION_TARGET,
  settings = {},
}: {
  universalIdentifier?: string;
  applicationId?: string;
  target?: TriggerTarget;
  settings?: Partial<DispatchableDatabaseEventTrigger['settings']>;
} = {}): DispatchableDatabaseEventTrigger => ({
  universalIdentifier,
  applicationId,
  target,
  type: 'DATABASE_EVENT',
  settings: {
    objectMetadataId: 'person-object-id',
    action: 'created',
    ...settings,
  },
});

const buildCronTrigger = ({
  universalIdentifier = 'cron-trigger',
  applicationId = APPLICATION_ID,
  target = LOGIC_FUNCTION_TARGET,
  spreadMs,
}: {
  universalIdentifier?: string;
  applicationId?: string;
  target?: TriggerTarget;
  spreadMs?: number;
} = {}): DispatchableCronTrigger => ({
  universalIdentifier,
  applicationId,
  target,
  type: 'CRON',
  settings: { pattern: '*/5 * * * *', spreadMs },
});

const buildAppEventTrigger = ({
  universalIdentifier = 'app-event-trigger',
  applicationId = APPLICATION_ID,
  target = LOGIC_FUNCTION_TARGET,
  settings = {},
}: {
  universalIdentifier?: string;
  applicationId?: string;
  target?: TriggerTarget;
  settings?: Partial<DispatchableAppEventTrigger['settings']>;
} = {}): DispatchableAppEventTrigger => ({
  universalIdentifier,
  applicationId,
  target,
  type: 'APP_EVENT',
  settings: {
    eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
    ...settings,
  },
});

const buildRecordEvent = (recordId: string, name: string): ObjectRecordEvent =>
  ({
    recordId,
    properties: { after: { id: recordId, name } },
  }) as ObjectRecordEvent;

const ALICE_EVENT = buildRecordEvent('alice-id', 'Alice');
const BOB_EVENT = buildRecordEvent('bob-id', 'Bob');

const OBJECT_METADATA = {
  id: 'person-object-id',
  nameSingular: 'person',
} as FlatObjectMetadata;

const WORKSPACE_EVENT_BATCH: WorkspaceEventBatch<ObjectRecordEvent> = {
  name: 'person.created',
  workspaceId: WORKSPACE_ID,
  objectMetadata: OBJECT_METADATA,
  events: [ALICE_EVENT, BOB_EVENT],
};

const OCCURRENCE: EventOccurrence = {
  id: 'occurrence-id',
  type: 'messageAdded',
  occurredAt: '2026-11-30T10:00:00.000Z',
  properties: { text: 'Hello' },
};

const buildTextCondition = (text: string): StoredExpressionTree => ({
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: { type: 'VARIABLE', path: 'event.properties.text' },
  right: { type: 'LITERAL', value: text },
});

const buildTargetService = (type: TriggerTarget['type']) => ({
  type,
  canListenToOtherApplications: type === 'WORKFLOW',
  findTriggers: jest
    .fn<Promise<DispatchableTrigger[]>, [string]>()
    .mockResolvedValue([]),
  isApplicationReady: jest.fn().mockReturnValue(true),
  getActingAgentId: jest.fn((target: TriggerTarget) =>
    target.type === 'AGENT' ? target.agentId : undefined,
  ),
  prepareRecordEventBatch: jest.fn().mockResolvedValue(undefined),
  enqueueRecordEventRuns: jest.fn().mockResolvedValue(undefined),
  resolveCronDeduplicationKey: jest.fn(
    async ({ trigger }: { trigger: DispatchableCronTrigger }) =>
      `deduplication-key:${trigger.universalIdentifier}`,
  ),
  getCronSpreadIdentifier: jest.fn(
    (trigger: DispatchableCronTrigger) => trigger.universalIdentifier,
  ),
  enqueueCronRun: jest.fn().mockResolvedValue(undefined),
  enqueueOnceRun: jest.fn().mockResolvedValue(undefined),
  enqueueAppEventRuns: jest.fn().mockResolvedValue(undefined),
});

describe('TriggerDispatchWorkspaceService', () => {
  let logicFunctionTargetService: ReturnType<typeof buildTargetService>;
  let agentTargetService: ReturnType<typeof buildTargetService>;
  let workflowTargetService: ReturnType<typeof buildTargetService>;
  let conversationTargetService: ReturnType<typeof buildTargetService>;
  let queryWorkspaces: jest.Mock;
  let findWorkspaces: jest.Mock;
  let bulkAdd: jest.Mock;
  let getOrRecompute: jest.Mock;
  let filterReadableEvents: jest.Mock;
  let filterMatchingEvents: jest.Mock;
  let shouldDispatch: jest.Mock;
  let captureExceptions: jest.Mock;
  let logWarning: jest.SpyInstance;
  let service: TriggerDispatchWorkspaceService;

  beforeEach(async () => {
    logWarning = jest.spyOn(Logger.prototype, 'warn').mockImplementation();

    logicFunctionTargetService = buildTargetService('LOGIC_FUNCTION');
    agentTargetService = buildTargetService('AGENT');
    workflowTargetService = buildTargetService('WORKFLOW');
    conversationTargetService = buildTargetService('CONVERSATION');

    queryWorkspaces = jest.fn().mockResolvedValue([{ id: WORKSPACE_ID }]);
    findWorkspaces = jest.fn(async ({ where: { id } }) =>
      (id.value as string[]).map((workspaceId) => ({ id: workspaceId })),
    );
    bulkAdd = jest.fn().mockResolvedValue(undefined);
    getOrRecompute = jest.fn().mockResolvedValue({
      flatApplicationMaps: {
        byId: {
          [APPLICATION_ID]: APPLICATION,
          [OTHER_APPLICATION_ID]: OTHER_APPLICATION,
        },
        idByUniversalIdentifier: {},
      },
    });
    filterReadableEvents = jest.fn(
      async ({
        eventBatch,
        events = eventBatch.events,
      }: {
        eventBatch: WorkspaceEventBatch<ObjectRecordEvent>;
        events?: ObjectRecordEvent[];
      }) => events,
    );
    filterMatchingEvents = jest.fn(
      async ({ events }: { events: ObjectRecordEvent[] }) => ({ events }),
    );
    shouldDispatch = jest.fn().mockResolvedValue(true);
    captureExceptions = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        TriggerDispatchWorkspaceService,
        {
          provide: getRepositoryToken(WorkspaceEntity),
          useValue: { query: queryWorkspaces, find: findWorkspaces },
        },
        {
          provide: getQueueToken(MessageQueue.triggerQueue),
          useValue: { bulkAdd },
        },
        { provide: WorkspaceCacheService, useValue: { getOrRecompute } },
        {
          provide: RecordEventPermissionsReadService,
          useValue: { filterReadableEvents },
        },
        {
          provide: DatabaseEventTriggerConditionService,
          useValue: {
            filterMatchingEvents,
          },
        },
        {
          provide: CronTriggerDeduplicationService,
          useValue: { shouldDispatch },
        },
        { provide: ExceptionHandlerService, useValue: { captureExceptions } },
        {
          provide: LogicFunctionTriggerTargetService,
          useValue: logicFunctionTargetService,
        },
        { provide: AgentTriggerTargetService, useValue: agentTargetService },
        {
          provide: WorkflowTriggerTargetWorkspaceService,
          useValue: workflowTargetService,
        },
        {
          provide: ConversationTriggerTargetService,
          useValue: conversationTargetService,
        },
      ],
    }).compile();

    service = module.get(TriggerDispatchWorkspaceService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe('dispatchRecordEventBatch', () => {
    const dispatchRecordEventBatch = (
      args: Partial<
        Parameters<
          TriggerDispatchWorkspaceService['dispatchRecordEventBatch']
        >[0]
      > = {},
    ) =>
      service.dispatchRecordEventBatch({
        workspaceEventBatch: WORKSPACE_EVENT_BATCH,
        targetTypes: ['LOGIC_FUNCTION', 'AGENT', 'WORKFLOW', 'CONVERSATION'],
        ...args,
      });

    it('should only run the database event triggers listening to the event', async () => {
      const listeningTrigger = buildDatabaseEventTrigger();

      logicFunctionTargetService.findTriggers.mockResolvedValue([
        listeningTrigger,
        buildDatabaseEventTrigger({
          universalIdentifier: 'company-trigger',
          settings: { objectMetadataId: 'company-object-id' },
        }),
        buildCronTrigger(),
        buildAppEventTrigger(),
      ]);

      await dispatchRecordEventBatch({ dispatchId: 'dispatch-id' });

      expect(
        logicFunctionTargetService.enqueueRecordEventRuns,
      ).toHaveBeenCalledTimes(1);
      expect(
        logicFunctionTargetService.enqueueRecordEventRuns,
      ).toHaveBeenCalledWith({
        workspaceEventBatch: WORKSPACE_EVENT_BATCH,
        matches: [
          {
            trigger: listeningTrigger,
            application: APPLICATION,
            events: [ALICE_EVENT, BOB_EVENT],
          },
        ],
        dispatchId: 'dispatch-id',
      });
      expect(agentTargetService.enqueueRecordEventRuns).not.toHaveBeenCalled();
      expect(
        workflowTargetService.enqueueRecordEventRuns,
      ).not.toHaveBeenCalled();
    });

    it('should skip the triggers of a missing or deleted application', async () => {
      getOrRecompute.mockResolvedValue({
        flatApplicationMaps: {
          byId: {
            [OTHER_APPLICATION_ID]: buildApplication(OTHER_APPLICATION_ID, {
              deletedAt: new Date('2026-01-01T00:00:00.000Z'),
            }),
          },
          idByUniversalIdentifier: {},
        },
      });
      logicFunctionTargetService.findTriggers.mockResolvedValue([
        buildDatabaseEventTrigger(),
        buildDatabaseEventTrigger({ applicationId: OTHER_APPLICATION_ID }),
      ]);

      await dispatchRecordEventBatch();

      expect(filterReadableEvents).not.toHaveBeenCalled();
      expect(
        logicFunctionTargetService.enqueueRecordEventRuns,
      ).not.toHaveBeenCalled();
    });

    it('should skip the triggers of an application the target is not ready for', async () => {
      const readyTrigger = buildDatabaseEventTrigger({
        applicationId: OTHER_APPLICATION_ID,
        target: WORKFLOW_TARGET,
      });

      workflowTargetService.isApplicationReady.mockImplementation(
        (application: FlatApplication) => application.id !== APPLICATION_ID,
      );
      workflowTargetService.findTriggers.mockResolvedValue([
        buildDatabaseEventTrigger({ target: WORKFLOW_TARGET }),
        readyTrigger,
      ]);

      await dispatchRecordEventBatch();

      expect(workflowTargetService.enqueueRecordEventRuns).toHaveBeenCalledWith(
        expect.objectContaining({
          matches: [expect.objectContaining({ trigger: readyTrigger })],
        }),
      );
    });
  });
});
