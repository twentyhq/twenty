import { Test } from '@nestjs/testing';

import { type EventOccurrence } from 'twenty-shared/application';
import { StepLogicalOperator, ViewFilterOperand } from 'twenty-shared/types';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { AutomatedTriggerType } from 'src/engine/core-modules/workflow/enums/automated-trigger-type.enum';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowConnectedAccountAccessService } from 'src/modules/workflow/common/services/workflow-connected-account-access.service';
import { type TriggerFilterSettings } from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';
import { WorkflowAppEventTriggerWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-app-event-trigger.workspace-service';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

const WORKSPACE_ID = 'workspace-id';
const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const WORKSPACE_CUSTOM_APPLICATION_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const CONNECTED_ACCOUNT_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

const OCCURRENCE: EventOccurrence = {
  id: 'occurrence-id',
  type: 'messageAdded',
  occurredAt: '2026-11-30T10:00:00.000Z',
  properties: { text: 'Hello' },
};

const buildTextFilter = (text: string): TriggerFilterSettings => ({
  stepFilterGroups: [
    { id: 'filter-group-id', logicalOperator: StepLogicalOperator.AND },
  ],
  stepFilters: [
    {
      id: 'filter-id',
      type: 'string',
      stepOutputKey: '{{trigger.properties.text}}',
      operand: ViewFilterOperand.IS,
      value: text,
      stepFilterGroupId: 'filter-group-id',
    },
  ],
});

describe('WorkflowAppEventTriggerWorkspaceService', () => {
  const claims = new Set<string>();
  let enqueueTriggerOrFailRun: jest.Mock;
  let getOrRecompute: jest.Mock;
  const areConnectedAccountsUsable = jest.fn();
  let service: WorkflowAppEventTriggerWorkspaceService;

  const buildCacheMaps = ({
    eventUniversalIdentifier = EVENT_UNIVERSAL_IDENTIFIER,
    isInstallPending = false,
    filter,
    triggerApplicationId = APPLICATION_ID,
    connectedAccountId,
  }: {
    eventUniversalIdentifier?: string;
    isInstallPending?: boolean;
    filter?: TriggerFilterSettings;
    triggerApplicationId?: string;
    connectedAccountId?: string;
  } = {}) => ({
    workflowAutomatedTriggerMaps: {
      byWorkflowId: {
        'workflow-id': {
          workflowId: 'workflow-id',
          coreWorkflowVersionId: 'workflow-version-id',
          applicationId: triggerApplicationId,
          type: AutomatedTriggerType.APP_EVENT,
          settings: { eventUniversalIdentifier, filter, connectedAccountId },
        },
      },
    },
    flatApplicationMaps: {
      byId: isInstallPending
        ? { [APPLICATION_ID]: { id: APPLICATION_ID, version: null } }
        : {},
    },
  });

  const triggerWorkflows = (connectedAccountId?: string) =>
    service.triggerWorkflows({
      workspaceId: WORKSPACE_ID,
      applicationId: APPLICATION_ID,
      eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
      occurrence: OCCURRENCE,
      connectedAccountId,
    });

  beforeEach(async () => {
    claims.clear();
    areConnectedAccountsUsable.mockReset().mockResolvedValue(true);
    enqueueTriggerOrFailRun = jest.fn().mockResolvedValue(true);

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

    getOrRecompute = jest.fn().mockResolvedValue(buildCacheMaps());
    const workspaceCacheService = { getOrRecompute };

    const module = await Test.createTestingModule({
      providers: [
        WorkflowAppEventTriggerWorkspaceService,
        { provide: WorkspaceCacheService, useValue: workspaceCacheService },
        {
          provide: WorkflowTriggerDispatchWorkspaceService,
          useValue: { enqueueTriggerOrFailRun },
        },
        {
          provide: CacheStorageNamespace.EngineWorkspace,
          useValue: cacheStorage,
        },
        {
          provide: WorkflowConnectedAccountAccessService,
          useValue: { areConnectedAccountsUsable },
        },
      ],
    }).compile();

    service = module.get(WorkflowAppEventTriggerWorkspaceService);
  });

  it('should start one run when the same occurrence is emitted twice', async () => {
    await triggerWorkflows();
    await triggerWorkflows();

    expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(1);
    expect(enqueueTriggerOrFailRun).toHaveBeenCalledWith(
      expect.objectContaining({
        jobData: expect.objectContaining({ payload: OCCURRENCE }),
        jobOptions: expect.objectContaining({
          id: 'appEvent.occurrence-id.workflow-id',
        }),
      }),
    );
  });

  it('should not start a workflow listening to another event', async () => {
    getOrRecompute.mockResolvedValue(
      buildCacheMaps({
        eventUniversalIdentifier: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      }),
    );

    await triggerWorkflows();

    expect(enqueueTriggerOrFailRun).not.toHaveBeenCalled();
  });

  it('should start a workflow whose filter the occurrence matches', async () => {
    getOrRecompute.mockResolvedValue(
      buildCacheMaps({ filter: buildTextFilter('Hello') }),
    );

    await triggerWorkflows();

    expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(1);
  });

  it('should not start a workflow whose filter the occurrence does not match', async () => {
    getOrRecompute.mockResolvedValue(
      buildCacheMaps({ filter: buildTextFilter('Goodbye') }),
    );

    await triggerWorkflows();

    expect(enqueueTriggerOrFailRun).not.toHaveBeenCalled();
  });

  it('should only start a workspace workflow bound to the connection of the occurrence', async () => {
    getOrRecompute.mockResolvedValue(
      buildCacheMaps({ triggerApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID }),
    );

    await triggerWorkflows(CONNECTED_ACCOUNT_ID);

    expect(enqueueTriggerOrFailRun).not.toHaveBeenCalled();

    getOrRecompute.mockResolvedValue(
      buildCacheMaps({
        triggerApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
        connectedAccountId: CONNECTED_ACCOUNT_ID,
      }),
    );

    await triggerWorkflows(CONNECTED_ACCOUNT_ID);

    expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(1);
  });

  it('should not start a workspace workflow once its account is archived', async () => {
    getOrRecompute.mockResolvedValue(
      buildCacheMaps({
        triggerApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
        connectedAccountId: CONNECTED_ACCOUNT_ID,
      }),
    );
    areConnectedAccountsUsable.mockResolvedValue(false);

    await triggerWorkflows(CONNECTED_ACCOUNT_ID);

    expect(enqueueTriggerOrFailRun).not.toHaveBeenCalled();
  });

  it('should start a workflow of the emitting application for any of its connections', async () => {
    await triggerWorkflows(CONNECTED_ACCOUNT_ID);

    expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(1);
  });

  it('should not start a workflow whose application is still installing', async () => {
    getOrRecompute.mockResolvedValue(
      buildCacheMaps({ isInstallPending: true }),
    );

    await triggerWorkflows();

    expect(enqueueTriggerOrFailRun).not.toHaveBeenCalled();
  });

  it('should let a retried emission through when the queue refused the run', async () => {
    enqueueTriggerOrFailRun.mockResolvedValueOnce(false);

    await triggerWorkflows();
    await triggerWorkflows();

    expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(2);
  });

  it('should release the claim when dispatching throws', async () => {
    enqueueTriggerOrFailRun.mockRejectedValueOnce(new Error('Redis down'));

    await expect(triggerWorkflows()).rejects.toThrow('Redis down');
    await triggerWorkflows();

    expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(2);
  });
});
