import { Test } from '@nestjs/testing';

import { type EventOccurrence } from 'twenty-shared/application';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
import { AutomatedTriggerType } from 'src/engine/core-modules/workflow/enums/automated-trigger-type.enum';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowAppEventTriggerWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-app-event-trigger.workspace-service';
import { WorkflowTriggerDispatchWorkspaceService } from 'src/modules/workflow/workflow-trigger/workspace-services/workflow-trigger-dispatch.workspace-service';

const WORKSPACE_ID = 'workspace-id';
const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const OCCURRENCE: EventOccurrence = {
  id: 'occurrence-id',
  type: 'messageAdded',
  occurredAt: '2026-11-30T10:00:00.000Z',
  properties: { text: 'Hello' },
};

describe('WorkflowAppEventTriggerWorkspaceService', () => {
  const claims = new Set<string>();
  let enqueueTriggerOrFailRun: jest.Mock;
  let service: WorkflowAppEventTriggerWorkspaceService;

  const triggerWorkflows = () =>
    service.triggerWorkflows({
      workspaceId: WORKSPACE_ID,
      eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
      occurrence: OCCURRENCE,
    });

  beforeEach(async () => {
    claims.clear();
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

    const workspaceCacheService = {
      getOrRecompute: jest.fn().mockResolvedValue({
        workflowAutomatedTriggerMaps: {
          byWorkflowId: {
            'workflow-id': {
              workflowId: 'workflow-id',
              coreWorkflowVersionId: 'workflow-version-id',
              applicationId: APPLICATION_ID,
              type: AutomatedTriggerType.APP_EVENT,
              settings: {
                eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
              },
            },
          },
        },
        flatApplicationMaps: { byId: {} },
      }),
    };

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
      ],
    }).compile();

    service = module.get(WorkflowAppEventTriggerWorkspaceService);
  });

  it('should start one run when the same occurrence is emitted twice', async () => {
    await triggerWorkflows();
    await triggerWorkflows();

    expect(enqueueTriggerOrFailRun).toHaveBeenCalledTimes(1);
    expect(enqueueTriggerOrFailRun.mock.calls[0][0].jobData.payload).toEqual(
      OCCURRENCE,
    );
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
