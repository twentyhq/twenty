import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { type EventOccurrence } from 'twenty-shared/application';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import {
  StepLogicalOperator,
  type StoredExpressionTree,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { In } from 'typeorm';

import { ConversationTriggerTargetService } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/services/conversation-trigger-target.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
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
  type LegacyDatabaseEventTriggerSettings,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import {
  type AgentTriggerTarget,
  type ConversationTriggerTarget,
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
import { type TriggerFilterSettings } from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';
import { WorkflowTriggerTargetWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-trigger-target.workspace-service';

const WORKSPACE_ID = 'workspace-id';
const OTHER_WORKSPACE_ID = 'other-workspace-id';
const SUSPENDED_WORKSPACE_ID = 'suspended-workspace-id';
const LEGACY_LOGIC_FUNCTION_WORKSPACE_ID = 'legacy-logic-function-workspace-id';
const LEGACY_AGENT_WORKSPACE_ID = 'legacy-agent-workspace-id';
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

const buildLegacyDatabaseEventTrigger = (
  settings: LegacyDatabaseEventTriggerSettings,
): DispatchableDatabaseEventTrigger => ({
  universalIdentifier: 'legacy-database-event-trigger',
  applicationId: APPLICATION_ID,
  target: LOGIC_FUNCTION_TARGET,
  type: 'DATABASE_EVENT',
  settings,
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

const buildFilter = ({
  stepOutputKey,
  value,
  stepFilterGroupId = 'filter-group-id',
}: {
  stepOutputKey: string;
  value: string;
  stepFilterGroupId?: string;
}): TriggerFilterSettings => ({
  stepFilterGroups: [
    { id: 'filter-group-id', logicalOperator: StepLogicalOperator.AND },
  ],
  stepFilters: [
    {
      id: 'filter-id',
      type: 'string',
      stepOutputKey,
      operand: ViewFilterOperand.IS,
      value,
      stepFilterGroupId,
    },
  ],
});

const CONVERSATION_TARGET: ConversationTriggerTarget = {
  type: 'CONVERSATION',
  inboxThreadId: 'thread-id',
  userWorkspaceId: 'user-workspace-id',
  memberApplicationId: null,
};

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
  getActingMember: jest.fn((target: TriggerTarget) =>
    target.type === 'CONVERSATION'
      ? {
          userWorkspaceId: target.userWorkspaceId,
          applicationId: target.memberApplicationId,
        }
      : undefined,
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
  findWorkspaceIdsHavingCronTriggersOutsideTriggerRows: jest
    .fn()
    .mockResolvedValue([]),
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
  let filterEventsMatchingLegacySettings: jest.Mock;
  let shouldDispatch: jest.Mock;
  let captureExceptions: jest.Mock;
  let logWarning: jest.SpyInstance;
  let logError: jest.SpyInstance;
  let resolveMemberAuthContext: jest.Mock;
  let service: TriggerDispatchWorkspaceService;

  beforeEach(async () => {
    logWarning = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    logError = jest.spyOn(Logger.prototype, 'error').mockImplementation();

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
    resolveMemberAuthContext = jest.fn();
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
    filterEventsMatchingLegacySettings = jest.fn(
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
          provide: UserWorkspaceAuthContextService,
          useValue: { resolve: resolveMemberAuthContext },
        },
        {
          provide: RecordEventPermissionsReadService,
          useValue: { filterReadableEvents },
        },
        {
          provide: DatabaseEventTriggerConditionService,
          useValue: {
            filterMatchingEvents,
            filterEventsMatchingLegacySettings,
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

    it('should match a conversation against what its member can read', async () => {
      const memberAuthContext = {
        type: 'user',
        userWorkspaceId: CONVERSATION_TARGET.userWorkspaceId,
      };
      const trigger = buildDatabaseEventTrigger({
        target: CONVERSATION_TARGET,
      });

      const otherTrigger = buildDatabaseEventTrigger({
        target: { ...CONVERSATION_TARGET, inboxThreadId: 'other-thread-id' },
      });

      conversationTargetService.findTriggers.mockResolvedValue([
        trigger,
        otherTrigger,
      ]);
      resolveMemberAuthContext.mockResolvedValue(memberAuthContext);
      filterReadableEvents.mockResolvedValue([ALICE_EVENT]);

      await dispatchRecordEventBatch();

      expect(resolveMemberAuthContext).toHaveBeenCalledTimes(1);
      expect(filterReadableEvents).toHaveBeenCalledTimes(1);
      expect(filterReadableEvents).toHaveBeenCalledWith(
        expect.objectContaining({ authContext: memberAuthContext }),
      );
      expect(filterMatchingEvents).toHaveBeenCalledWith(
        expect.objectContaining({ memberAuthContext, events: [ALICE_EVENT] }),
      );
      expect(
        conversationTargetService.enqueueRecordEventRuns,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          matches: [
            { trigger, application: APPLICATION, events: [ALICE_EVENT] },
            {
              trigger: otherTrigger,
              application: APPLICATION,
              events: [ALICE_EVENT],
            },
          ],
        }),
      );
    });

    it('should skip a conversation whose member can no longer act', async () => {
      conversationTargetService.findTriggers.mockResolvedValue([
        buildDatabaseEventTrigger({ target: CONVERSATION_TARGET }),
      ]);
      resolveMemberAuthContext.mockRejectedValue(
        new AuthException(
          'User is not a member of the workspace',
          AuthExceptionCode.FORBIDDEN_EXCEPTION,
        ),
      );

      await dispatchRecordEventBatch();

      expect(filterReadableEvents).not.toHaveBeenCalled();
      expect(
        conversationTargetService.enqueueRecordEventRuns,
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

    it('should only ask the requested target types', async () => {
      for (const targetService of [
        logicFunctionTargetService,
        agentTargetService,
        workflowTargetService,
      ]) {
        targetService.findTriggers.mockResolvedValue([
          buildDatabaseEventTrigger(),
        ]);
      }

      await dispatchRecordEventBatch({ targetTypes: ['WORKFLOW'] });

      expect(logicFunctionTargetService.findTriggers).not.toHaveBeenCalled();
      expect(agentTargetService.findTriggers).not.toHaveBeenCalled();
      expect(
        logicFunctionTargetService.enqueueRecordEventRuns,
      ).not.toHaveBeenCalled();
      expect(agentTargetService.enqueueRecordEventRuns).not.toHaveBeenCalled();
      expect(
        workflowTargetService.enqueueRecordEventRuns,
      ).toHaveBeenCalledTimes(1);
    });

    it('should read the events once for the triggers of one application', async () => {
      logicFunctionTargetService.findTriggers.mockResolvedValue([
        buildDatabaseEventTrigger({ universalIdentifier: 'first-trigger' }),
        buildDatabaseEventTrigger({ universalIdentifier: 'second-trigger' }),
        buildDatabaseEventTrigger({
          universalIdentifier: 'other-application-trigger',
          applicationId: OTHER_APPLICATION_ID,
        }),
      ]);
      filterReadableEvents.mockResolvedValue([ALICE_EVENT]);

      await dispatchRecordEventBatch();

      expect(filterReadableEvents).toHaveBeenCalledTimes(2);
      expect(filterReadableEvents).toHaveBeenCalledWith({
        authContext: {
          type: 'application',
          workspace: { id: WORKSPACE_ID },
          application: APPLICATION,
          agentId: undefined,
        },
        eventBatch: WORKSPACE_EVENT_BATCH,
        events: [ALICE_EVENT, BOB_EVENT],
      });
      expect(
        logicFunctionTargetService.enqueueRecordEventRuns,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          matches: [
            expect.objectContaining({ events: [ALICE_EVENT] }),
            expect.objectContaining({ events: [ALICE_EVENT] }),
            expect.objectContaining({ events: [ALICE_EVENT] }),
          ],
        }),
      );
    });

    it('should read the events once per acting agent of an application', async () => {
      agentTargetService.findTriggers.mockResolvedValue([
        buildDatabaseEventTrigger({
          universalIdentifier: 'first-agent-trigger',
          target: buildAgentTarget('first-agent-id'),
        }),
        buildDatabaseEventTrigger({
          universalIdentifier: 'first-agent-other-trigger',
          target: buildAgentTarget('first-agent-id'),
        }),
        buildDatabaseEventTrigger({
          universalIdentifier: 'second-agent-trigger',
          target: buildAgentTarget('second-agent-id'),
        }),
      ]);

      await dispatchRecordEventBatch();

      expect(
        filterReadableEvents.mock.calls.map(
          ([{ authContext }]) => authContext.agentId,
        ),
      ).toEqual(['first-agent-id', 'second-agent-id']);
    });

    it('should apply permissions to the events the target prepared for the trigger', async () => {
      const trigger = buildDatabaseEventTrigger({ target: WORKFLOW_TARGET });
      const otherApplicationTrigger = buildDatabaseEventTrigger({
        universalIdentifier: 'other-application-trigger',
        applicationId: OTHER_APPLICATION_ID,
        target: WORKFLOW_TARGET,
      });
      const preparedEvent = buildRecordEvent('alice-id', 'Prepared Alice');

      workflowTargetService.findTriggers.mockResolvedValue([
        trigger,
        otherApplicationTrigger,
        buildCronTrigger({ target: WORKFLOW_TARGET }),
      ]);
      workflowTargetService.prepareRecordEventBatch.mockResolvedValue(
        ({ application }: { application: FlatApplication }) =>
          application.id === APPLICATION_ID ? [preparedEvent] : [BOB_EVENT],
      );

      await dispatchRecordEventBatch();

      expect(
        workflowTargetService.prepareRecordEventBatch,
      ).toHaveBeenCalledTimes(1);
      expect(
        workflowTargetService.prepareRecordEventBatch,
      ).toHaveBeenCalledWith({
        workspaceEventBatch: WORKSPACE_EVENT_BATCH,
        triggers: [
          { trigger, application: APPLICATION },
          { trigger: otherApplicationTrigger, application: OTHER_APPLICATION },
        ],
      });
      expect(filterReadableEvents).toHaveBeenCalledWith(
        expect.objectContaining({
          eventBatch: WORKSPACE_EVENT_BATCH,
          events: [preparedEvent],
        }),
      );
      expect(workflowTargetService.enqueueRecordEventRuns).toHaveBeenCalledWith(
        expect.objectContaining({
          matches: [
            { trigger, application: APPLICATION, events: [preparedEvent] },
            {
              trigger: otherApplicationTrigger,
              application: OTHER_APPLICATION,
              events: [BOB_EVENT],
            },
          ],
        }),
      );
    });

    it('should match the readable events against the watched fields and the condition of the trigger', async () => {
      const conditionTree = { type: 'literal', value: true };

      agentTargetService.findTriggers.mockResolvedValue([
        buildDatabaseEventTrigger({
          target: buildAgentTarget('agent-id'),
          settings: {
            action: undefined,
            watchedFieldMetadataIds: ['name-field-id'],
            conditionTree,
          },
        }),
      ]);
      filterReadableEvents.mockResolvedValue([ALICE_EVENT]);

      await dispatchRecordEventBatch();

      expect(filterMatchingEvents).toHaveBeenCalledWith({
        workspaceId: WORKSPACE_ID,
        objectMetadata: OBJECT_METADATA,
        events: [ALICE_EVENT],
        eventName: 'person.created',
        watchedFieldMetadataIds: ['name-field-id'],
        conditionTree,
        application: APPLICATION,
        agentId: 'agent-id',
      });
    });

    describe('a trigger read from a legacy store', () => {
      it('should listen to the event its settings name', async () => {
        const listeningTrigger = buildLegacyDatabaseEventTrigger({
          eventName: 'person.*',
        });

        logicFunctionTargetService.findTriggers.mockResolvedValue([
          listeningTrigger,
          buildLegacyDatabaseEventTrigger({ eventName: 'company.created' }),
        ]);

        await dispatchRecordEventBatch();

        expect(
          logicFunctionTargetService.enqueueRecordEventRuns,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            matches: [
              {
                trigger: listeningTrigger,
                application: APPLICATION,
                events: [ALICE_EVENT, BOB_EVENT],
              },
            ],
          }),
        );
      });

      it('should match the readable events against the updated fields and the condition its settings store', async () => {
        const settings = {
          eventName: 'person.created',
          updatedFields: ['name'],
          condition: 'name == "Alice"',
        };

        logicFunctionTargetService.findTriggers.mockResolvedValue([
          buildLegacyDatabaseEventTrigger(settings),
        ]);
        filterEventsMatchingLegacySettings.mockResolvedValue({
          events: [ALICE_EVENT],
        });

        await dispatchRecordEventBatch();

        expect(filterEventsMatchingLegacySettings).toHaveBeenCalledWith({
          settings,
          workspaceId: WORKSPACE_ID,
          objectMetadata: OBJECT_METADATA,
          events: [ALICE_EVENT, BOB_EVENT],
          eventName: 'person.created',
          application: APPLICATION,
          agentId: undefined,
        });
        expect(filterMatchingEvents).not.toHaveBeenCalled();
        expect(
          logicFunctionTargetService.enqueueRecordEventRuns,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            matches: [expect.objectContaining({ events: [ALICE_EVENT] })],
          }),
        );
      });
    });

    describe('a workflow trigger read from its legacy store', () => {
      it('should drop the events its step filter does not match', async () => {
        const trigger = buildDatabaseEventTrigger({
          target: WORKFLOW_TARGET,
          settings: {
            filter: buildFilter({
              stepOutputKey: '{{trigger.properties.after.name}}',
              value: 'Alice',
            }),
          },
        });

        workflowTargetService.findTriggers.mockResolvedValue([trigger]);

        await dispatchRecordEventBatch();

        expect(
          workflowTargetService.enqueueRecordEventRuns,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            matches: [
              { trigger, application: APPLICATION, events: [ALICE_EVENT] },
            ],
          }),
        );
      });

      it('should drop the events of a step filter that cannot be evaluated instead of failing', async () => {
        const healthyTrigger = buildDatabaseEventTrigger({
          universalIdentifier: 'healthy-trigger',
          target: WORKFLOW_TARGET,
        });

        workflowTargetService.findTriggers.mockResolvedValue([
          buildDatabaseEventTrigger({
            universalIdentifier: 'broken-filter-trigger',
            target: WORKFLOW_TARGET,
            settings: {
              filter: buildFilter({
                stepOutputKey: '{{trigger.properties.after.name}}',
                value: 'Alice',
                stepFilterGroupId: 'missing-filter-group-id',
              }),
            },
          }),
          healthyTrigger,
        ]);

        await dispatchRecordEventBatch();

        expect(logError).toHaveBeenCalledWith(
          expect.stringContaining('broken-filter-trigger'),
        );
        expect(
          workflowTargetService.enqueueRecordEventRuns,
        ).toHaveBeenCalledWith(
          expect.objectContaining({
            matches: [expect.objectContaining({ trigger: healthyTrigger })],
          }),
        );
      });
    });

    it('should log a condition that failed to evaluate and not run its trigger', async () => {
      const BROKEN_CONDITION_TREE = { type: 'field', name: 'nope' };

      const healthyTrigger = buildDatabaseEventTrigger({
        universalIdentifier: 'healthy-trigger',
      });

      logicFunctionTargetService.findTriggers.mockResolvedValue([
        buildDatabaseEventTrigger({
          universalIdentifier: 'broken-trigger',
          settings: { conditionTree: BROKEN_CONDITION_TREE },
        }),
        healthyTrigger,
      ]);
      filterMatchingEvents.mockImplementation(
        async ({
          events,
          conditionTree,
        }: {
          events: ObjectRecordEvent[];
          conditionTree?: object;
        }) =>
          conditionTree === BROKEN_CONDITION_TREE
            ? { events: [], conditionErrorMessage: 'Unknown field "nope"' }
            : { events },
      );

      await dispatchRecordEventBatch();

      expect(logWarning).toHaveBeenCalledWith(
        expect.stringMatching(/broken-trigger.*Unknown field "nope"/),
      );
      expect(
        logicFunctionTargetService.enqueueRecordEventRuns,
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          matches: [expect.objectContaining({ trigger: healthyTrigger })],
        }),
      );
    });

    it('should not enqueue anything when no trigger has an event left', async () => {
      logicFunctionTargetService.findTriggers.mockResolvedValue([
        buildDatabaseEventTrigger(),
      ]);
      filterReadableEvents.mockResolvedValue([]);

      await dispatchRecordEventBatch();

      expect(
        logicFunctionTargetService.enqueueRecordEventRuns,
      ).not.toHaveBeenCalled();
    });

    describe.each([
      ['a logic function', () => logicFunctionTargetService],
      ['an agent', () => agentTargetService],
      ['a workflow', () => workflowTargetService],
    ])('for a trigger of %s', (_, getTargetService) => {
      it.each<[string, DispatchableDatabaseEventTrigger['settings'], boolean]>([
        ['any object', { action: 'created' }, true],
        ['any action', { objectMetadataId: 'person-object-id' }, true],
        ['any action on any object', {}, true],
        ['another action', { action: 'deleted' }, false],
        [
          'an object that is gone',
          { objectMetadataId: null, action: 'created' },
          false,
        ],
      ])(
        'should say whether listening to %s runs it',
        async (_description, settings, isExpectedToRun) => {
          const targetService = getTargetService();

          targetService.findTriggers.mockResolvedValue([
            { ...buildDatabaseEventTrigger(), settings },
          ]);

          await dispatchRecordEventBatch();

          expect(targetService.enqueueRecordEventRuns).toHaveBeenCalledTimes(
            isExpectedToRun ? 1 : 0,
          );
        },
      );

      it('should hand over its batch mode, watched fields and condition', async () => {
        const targetService = getTargetService();
        const trigger = buildDatabaseEventTrigger({
          settings: {
            batchMode: true,
            watchedFieldMetadataIds: ['name-field-id'],
            conditionTree: { type: 'literal', value: true },
          },
        });

        targetService.findTriggers.mockResolvedValue([trigger]);
        filterMatchingEvents.mockResolvedValue({ events: [BOB_EVENT] });

        await dispatchRecordEventBatch();

        expect(filterMatchingEvents).toHaveBeenCalledWith(
          expect.objectContaining({
            watchedFieldMetadataIds: ['name-field-id'],
            conditionTree: { type: 'literal', value: true },
          }),
        );
        expect(targetService.enqueueRecordEventRuns).toHaveBeenCalledWith(
          expect.objectContaining({
            matches: [
              { trigger, application: APPLICATION, events: [BOB_EVENT] },
            ],
          }),
        );
      });
    });

    it('should still dispatch to the other targets when one fails, then fail', async () => {
      for (const targetService of [
        logicFunctionTargetService,
        agentTargetService,
        workflowTargetService,
      ]) {
        targetService.findTriggers.mockResolvedValue([
          buildDatabaseEventTrigger(),
        ]);
      }
      logicFunctionTargetService.enqueueRecordEventRuns.mockRejectedValue(
        new Error('Queue down'),
      );

      await expect(dispatchRecordEventBatch()).rejects.toThrow('Queue down');

      expect(agentTargetService.enqueueRecordEventRuns).toHaveBeenCalledTimes(
        1,
      );
      expect(
        workflowTargetService.enqueueRecordEventRuns,
      ).toHaveBeenCalledTimes(1);
    });
  });

  describe('dispatchAppEventOccurrence', () => {
    const dispatchAppEventOccurrence = (connectedAccountId?: string) =>
      service.dispatchAppEventOccurrence({
        workspaceId: WORKSPACE_ID,
        emittingApplicationId: APPLICATION_ID,
        eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
        occurrence: OCCURRENCE,
        connectedAccountId,
      });

    describe('a workflow trigger read from its legacy store', () => {
      it('should only run on the occurrences its step filter matches', async () => {
        const matchingTrigger = buildAppEventTrigger({
          universalIdentifier: 'matching-trigger',
          target: WORKFLOW_TARGET,
          settings: {
            filter: buildFilter({
              stepOutputKey: '{{trigger.properties.text}}',
              value: 'Hello',
            }),
          },
        });

        workflowTargetService.findTriggers.mockResolvedValue([
          matchingTrigger,
          buildAppEventTrigger({
            universalIdentifier: 'other-text-trigger',
            target: WORKFLOW_TARGET,
            settings: {
              filter: buildFilter({
                stepOutputKey: '{{trigger.properties.text}}',
                value: 'Goodbye',
              }),
            },
          }),
          buildAppEventTrigger({
            universalIdentifier: 'broken-filter-trigger',
            target: WORKFLOW_TARGET,
            settings: {
              filter: buildFilter({
                stepOutputKey: '{{trigger.properties.text}}',
                value: 'Hello',
                stepFilterGroupId: 'missing-filter-group-id',
              }),
            },
          }),
        ]);

        await dispatchAppEventOccurrence();

        expect(workflowTargetService.enqueueAppEventRuns).toHaveBeenCalledWith(
          expect.objectContaining({
            triggers: [{ trigger: matchingTrigger, application: APPLICATION }],
          }),
        );
      });
    });

    it('should hand each target all its triggers listening to the event', async () => {
      const firstTrigger = buildAppEventTrigger({
        universalIdentifier: 'first-trigger',
      });
      const secondTrigger = buildAppEventTrigger({
        universalIdentifier: 'second-trigger',
      });

      logicFunctionTargetService.findTriggers.mockResolvedValue([
        firstTrigger,
        secondTrigger,
        buildAppEventTrigger({
          universalIdentifier: 'other-event-trigger',
          settings: { eventUniversalIdentifier: 'other-event' },
        }),
        buildCronTrigger(),
        buildDatabaseEventTrigger(),
      ]);

      await dispatchAppEventOccurrence();

      expect(
        logicFunctionTargetService.enqueueAppEventRuns,
      ).toHaveBeenCalledTimes(1);
      expect(
        logicFunctionTargetService.enqueueAppEventRuns,
      ).toHaveBeenCalledWith({
        workspaceId: WORKSPACE_ID,
        emittingApplicationId: APPLICATION_ID,
        eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
        occurrence: OCCURRENCE,
        triggers: [
          { trigger: firstTrigger, application: APPLICATION },
          { trigger: secondTrigger, application: APPLICATION },
        ],
      });
      expect(agentTargetService.enqueueAppEventRuns).not.toHaveBeenCalled();
      expect(workflowTargetService.enqueueAppEventRuns).not.toHaveBeenCalled();
    });

    it('should keep the triggers of another application for the targets that listen to other applications', async () => {
      for (const targetService of [
        logicFunctionTargetService,
        agentTargetService,
        workflowTargetService,
      ]) {
        targetService.findTriggers.mockResolvedValue([
          buildAppEventTrigger({ applicationId: OTHER_APPLICATION_ID }),
        ]);
      }

      await dispatchAppEventOccurrence();

      expect(
        logicFunctionTargetService.enqueueAppEventRuns,
      ).not.toHaveBeenCalled();
      expect(agentTargetService.enqueueAppEventRuns).not.toHaveBeenCalled();
      expect(workflowTargetService.enqueueAppEventRuns).toHaveBeenCalledTimes(
        1,
      );
    });

    it.each(['LOGIC_FUNCTION', 'AGENT', 'WORKFLOW'] as const)(
      'should only reach the %s triggers of the connection the occurrence happened on',
      async (targetType) => {
        const targetService = {
          LOGIC_FUNCTION: logicFunctionTargetService,
          AGENT: agentTargetService,
          WORKFLOW: workflowTargetService,
        }[targetType];
        const triggerOfConnection = buildAppEventTrigger({
          universalIdentifier: 'trigger-of-connection',
          settings: { connectedAccountId: CONNECTED_ACCOUNT_ID },
        });
        const triggerOfAnyConnection = buildAppEventTrigger({
          universalIdentifier: 'trigger-of-any-connection',
        });

        targetService.findTriggers.mockResolvedValue([
          triggerOfConnection,
          triggerOfAnyConnection,
          buildAppEventTrigger({
            universalIdentifier: 'trigger-of-other-connection',
            settings: { connectedAccountId: 'other-connected-account-id' },
          }),
        ]);

        await dispatchAppEventOccurrence(CONNECTED_ACCOUNT_ID);

        expect(targetService.enqueueAppEventRuns).toHaveBeenCalledWith(
          expect.objectContaining({
            triggers: [
              { trigger: triggerOfConnection, application: APPLICATION },
              { trigger: triggerOfAnyConnection, application: APPLICATION },
            ],
          }),
        );
      },
    );

    it.each(['LOGIC_FUNCTION', 'AGENT', 'WORKFLOW'] as const)(
      'should only run the %s triggers whose condition the occurrence matches',
      async (targetType) => {
        const targetService = {
          LOGIC_FUNCTION: logicFunctionTargetService,
          AGENT: agentTargetService,
          WORKFLOW: workflowTargetService,
        }[targetType];
        const matchingTrigger = buildAppEventTrigger({
          universalIdentifier: 'matching-trigger',
          settings: { conditionTree: buildTextCondition('Hello') },
        });

        targetService.findTriggers.mockResolvedValue([
          matchingTrigger,
          buildAppEventTrigger({
            universalIdentifier: 'other-text-trigger',
            settings: { conditionTree: buildTextCondition('Goodbye') },
          }),
          buildAppEventTrigger({
            universalIdentifier: 'broken-condition-trigger',
            settings: {
              conditionTree: {
                type: 'FIELD',
                fieldUniversalIdentifier: 'field-universal-identifier',
              },
            },
          }),
        ]);

        await dispatchAppEventOccurrence();

        expect(targetService.enqueueAppEventRuns).toHaveBeenCalledWith(
          expect.objectContaining({
            triggers: [{ trigger: matchingTrigger, application: APPLICATION }],
          }),
        );
        expect(logWarning).toHaveBeenCalledTimes(1);
        expect(logWarning).toHaveBeenCalledWith(
          expect.stringContaining('broken-condition-trigger'),
        );
      },
    );

    it('should not run the triggers of an application that is missing or not ready', async () => {
      workflowTargetService.isApplicationReady.mockReturnValue(false);
      workflowTargetService.findTriggers.mockResolvedValue([
        buildAppEventTrigger({ target: WORKFLOW_TARGET }),
      ]);
      logicFunctionTargetService.findTriggers.mockResolvedValue([
        buildAppEventTrigger({ applicationId: 'unknown-application-id' }),
      ]);

      await dispatchAppEventOccurrence();

      expect(workflowTargetService.enqueueAppEventRuns).not.toHaveBeenCalled();
      expect(
        logicFunctionTargetService.enqueueAppEventRuns,
      ).not.toHaveBeenCalled();
    });

    it('should still reach the other targets when one refuses the occurrence, then fail', async () => {
      for (const targetService of [
        logicFunctionTargetService,
        agentTargetService,
        workflowTargetService,
      ]) {
        targetService.findTriggers.mockResolvedValue([buildAppEventTrigger()]);
      }
      logicFunctionTargetService.enqueueAppEventRuns.mockRejectedValue(
        new Error('Enqueue refused'),
      );

      await expect(dispatchAppEventOccurrence()).rejects.toThrow(
        'Enqueue refused',
      );

      expect(agentTargetService.enqueueAppEventRuns).toHaveBeenCalledTimes(1);
      expect(workflowTargetService.enqueueAppEventRuns).toHaveBeenCalledTimes(
        1,
      );
    });
  });

  describe('enqueueDueCronTriggerDispatches', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(NOW);
    });

    it('should enqueue one job per active workspace that has cron triggers, without reading any trigger', async () => {
      queryWorkspaces.mockResolvedValue([
        { id: WORKSPACE_ID },
        { id: SUSPENDED_WORKSPACE_ID },
      ]);
      workflowTargetService.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows.mockResolvedValue(
        [WORKSPACE_ID, OTHER_WORKSPACE_ID],
      );
      logicFunctionTargetService.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows.mockResolvedValue(
        [LEGACY_LOGIC_FUNCTION_WORKSPACE_ID],
      );
      agentTargetService.findWorkspaceIdsHavingCronTriggersOutsideTriggerRows.mockResolvedValue(
        [LEGACY_AGENT_WORKSPACE_ID, OTHER_WORKSPACE_ID],
      );
      findWorkspaces.mockResolvedValue([
        { id: WORKSPACE_ID },
        { id: OTHER_WORKSPACE_ID },
      ]);

      await service.enqueueDueCronTriggerDispatches({ targetTypes: ['AGENT'] });

      expect(findWorkspaces).toHaveBeenCalledWith({
        select: { id: true },
        where: {
          id: In([
            WORKSPACE_ID,
            SUSPENDED_WORKSPACE_ID,
            LEGACY_LOGIC_FUNCTION_WORKSPACE_ID,
            LEGACY_AGENT_WORKSPACE_ID,
            OTHER_WORKSPACE_ID,
          ]),
          activationStatus: WorkspaceActivationStatus.ACTIVE,
        },
      });
      expect(bulkAdd).toHaveBeenCalledWith(
        'DispatchWorkspaceCronTriggersJob',
        [WORKSPACE_ID, OTHER_WORKSPACE_ID].map((workspaceId) => ({
          data: {
            workspaceId,
            firedAt: NOW.toISOString(),
            targetTypes: ['AGENT'],
          },
          workspaceId,
          isWorkspaceJob: true,
        })),
      );
      expect(logicFunctionTargetService.findTriggers).not.toHaveBeenCalled();
      expect(getOrRecompute).not.toHaveBeenCalled();
    });

    it('should enqueue nothing when no workspace has a cron trigger', async () => {
      queryWorkspaces.mockResolvedValue([]);

      await service.enqueueDueCronTriggerDispatches();

      expect(bulkAdd).not.toHaveBeenCalled();
    });
  });

  describe('dispatchDueCronTriggers', () => {
    const dispatchDueCronTriggers = (
      args: Partial<
        Parameters<
          TriggerDispatchWorkspaceService['dispatchDueCronTriggers']
        >[0]
      > = {},
    ) =>
      service.dispatchDueCronTriggers({
        workspaceId: WORKSPACE_ID,
        firedAt: NOW,
        ...args,
      });

    it('should enqueue the due cron triggers of the workspace, as of the time the tick fired', async () => {
      const cronTrigger = buildCronTrigger();

      logicFunctionTargetService.findTriggers.mockResolvedValue([
        cronTrigger,
        buildDatabaseEventTrigger(),
        buildAppEventTrigger(),
      ]);

      await dispatchDueCronTriggers();

      expect(shouldDispatch).toHaveBeenCalledTimes(1);
      expect(shouldDispatch).toHaveBeenCalledWith(
        'deduplication-key:cron-trigger',
        '*/5 * * * *',
        NOW,
      );
      expect(
        logicFunctionTargetService.resolveCronDeduplicationKey,
      ).toHaveBeenCalledWith({
        workspaceId: WORKSPACE_ID,
        trigger: cronTrigger,
      });
      expect(logicFunctionTargetService.enqueueCronRun.mock.calls).toEqual([
        [
          {
            trigger: cronTrigger,
            application: APPLICATION,
            workspaceId: WORKSPACE_ID,
            firedAt: NOW,
          },
        ],
      ]);
    });

    it('should enqueue a trigger that fires once from its date on, even when another one fails', async () => {
      const buildOnceTrigger = (
        universalIdentifier: string,
        at: Date,
      ): DispatchableTrigger => ({
        universalIdentifier,
        applicationId: APPLICATION_ID,
        target: CONVERSATION_TARGET,
        type: 'ONCE',
        settings: { at: at.toISOString() },
      });
      const failingTrigger = buildOnceTrigger('failing', NOW);
      const lateTrigger = buildOnceTrigger(
        'late',
        new Date(NOW.getTime() - 60 * 60_000),
      );

      conversationTargetService.findTriggers.mockResolvedValue([
        failingTrigger,
        lateTrigger,
        buildOnceTrigger('not-due', new Date(NOW.getTime() + 1)),
      ]);
      conversationTargetService.enqueueOnceRun.mockRejectedValueOnce(
        new Error('queue unavailable'),
      );

      await service.dispatchDueCronTriggers({
        workspaceId: WORKSPACE_ID,
        firedAt: NOW,
      });

      expect(
        conversationTargetService.enqueueOnceRun.mock.calls.map(
          ([{ trigger }]) => trigger,
        ),
      ).toEqual([failingTrigger, lateTrigger]);
      expect(captureExceptions).toHaveBeenCalledTimes(1);
    });

    it('should not enqueue a cron trigger that is not due', async () => {
      logicFunctionTargetService.findTriggers.mockResolvedValue([
        buildCronTrigger(),
      ]);
      shouldDispatch.mockResolvedValue(false);

      await dispatchDueCronTriggers();

      expect(logicFunctionTargetService.enqueueCronRun).not.toHaveBeenCalled();
    });

    it('should not enqueue a cron trigger that has no pattern', async () => {
      const cronTrigger = buildCronTrigger();

      logicFunctionTargetService.findTriggers.mockResolvedValue([
        { ...cronTrigger, settings: { pattern: '' } },
      ]);

      await dispatchDueCronTriggers();

      expect(shouldDispatch).not.toHaveBeenCalled();
      expect(logicFunctionTargetService.enqueueCronRun).not.toHaveBeenCalled();
    });

    it('should not enqueue the cron triggers of a missing or not ready application', async () => {
      workflowTargetService.isApplicationReady.mockReturnValue(false);
      workflowTargetService.findTriggers.mockResolvedValue([
        buildCronTrigger({ target: WORKFLOW_TARGET }),
      ]);
      logicFunctionTargetService.findTriggers.mockResolvedValue([
        buildCronTrigger({ applicationId: 'unknown-application-id' }),
      ]);

      await dispatchDueCronTriggers();

      expect(shouldDispatch).not.toHaveBeenCalled();
      expect(workflowTargetService.enqueueCronRun).not.toHaveBeenCalled();
      expect(logicFunctionTargetService.enqueueCronRun).not.toHaveBeenCalled();
    });

    it.each([
      ['a logic function', () => logicFunctionTargetService],
      ['an agent', () => agentTargetService],
      ['a workflow', () => workflowTargetService],
    ])(
      'should shift the due time of a spread trigger of %s by the offset of what its target spreads on',
      async (_, getTargetService) => {
        const targetService = getTargetService();
        const spreadMs = 30 * 60_000;
        const spreadIdentifiers = ['first-target', 'second-target'];
        const spreadOffsets = spreadIdentifiers.map(
          (triggerUniversalIdentifier) =>
            computeCronTriggerSpreadOffsetMs({
              workspaceId: WORKSPACE_ID,
              triggerUniversalIdentifier,
              spreadMs,
            }),
        );

        targetService.getCronSpreadIdentifier.mockImplementation(
          (trigger: DispatchableCronTrigger) =>
            trigger.universalIdentifier.replace('trigger', 'target'),
        );
        targetService.findTriggers.mockResolvedValue(
          ['first-trigger', 'second-trigger'].map((universalIdentifier) =>
            buildCronTrigger({ universalIdentifier, spreadMs }),
          ),
        );

        await dispatchDueCronTriggers();

        // Guards the fixture: two triggers sharing an offset would not show the shift is per trigger
        expect(new Set(spreadOffsets).size).toBe(2);
        expect(shouldDispatch.mock.calls.map(([, , date]) => date)).toEqual(
          spreadOffsets.map(
            (spreadOffsetMs) => new Date(NOW.getTime() - spreadOffsetMs),
          ),
        );
        expect(targetService.enqueueCronRun).toHaveBeenCalledWith(
          expect.objectContaining({ firedAt: NOW }),
        );
      },
    );

    it('should not shift the due time for a spread that is not valid', async () => {
      logicFunctionTargetService.findTriggers.mockResolvedValue([
        buildCronTrigger({ spreadMs: 1 }),
      ]);

      await dispatchDueCronTriggers();

      expect(shouldDispatch).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        NOW,
      );
    });

    it('should report a failing trigger and keep dispatching the next ones', async () => {
      const failingTrigger = buildCronTrigger({
        universalIdentifier: 'failing-trigger',
      });
      const nextTrigger = buildCronTrigger({
        universalIdentifier: 'next-trigger',
      });
      const failure = new Error('Queue down');

      logicFunctionTargetService.findTriggers.mockResolvedValue([
        failingTrigger,
        nextTrigger,
      ]);
      logicFunctionTargetService.enqueueCronRun.mockImplementation(
        async ({ trigger }: { trigger: DispatchableCronTrigger }) => {
          if (trigger === failingTrigger) {
            throw failure;
          }
        },
      );

      await dispatchDueCronTriggers();

      expect(captureExceptions).toHaveBeenCalledTimes(1);
      expect(captureExceptions).toHaveBeenCalledWith([failure], {
        workspace: { id: WORKSPACE_ID },
      });
      expect(logicFunctionTargetService.enqueueCronRun).toHaveBeenCalledWith(
        expect.objectContaining({ trigger: nextTrigger }),
      );
    });

    it('should dispatch the other targets and then fail when the triggers of one cannot be read', async () => {
      workflowTargetService.findTriggers.mockRejectedValue(
        new Error('Cache unavailable'),
      );
      logicFunctionTargetService.findTriggers.mockResolvedValue([
        buildCronTrigger(),
      ]);

      await expect(dispatchDueCronTriggers()).rejects.toThrow(
        'Cache unavailable',
      );

      expect(logicFunctionTargetService.enqueueCronRun).toHaveBeenCalledTimes(
        1,
      );
    });

    it('should only ask the requested target types', async () => {
      for (const targetService of [
        logicFunctionTargetService,
        agentTargetService,
        workflowTargetService,
      ]) {
        targetService.findTriggers.mockResolvedValue([buildCronTrigger()]);
      }

      await dispatchDueCronTriggers({ targetTypes: ['AGENT'] });

      expect(logicFunctionTargetService.findTriggers).not.toHaveBeenCalled();
      expect(workflowTargetService.findTriggers).not.toHaveBeenCalled();
      expect(logicFunctionTargetService.enqueueCronRun).not.toHaveBeenCalled();
      expect(workflowTargetService.enqueueCronRun).not.toHaveBeenCalled();
      expect(agentTargetService.enqueueCronRun).toHaveBeenCalledTimes(1);
    });
  });
});
