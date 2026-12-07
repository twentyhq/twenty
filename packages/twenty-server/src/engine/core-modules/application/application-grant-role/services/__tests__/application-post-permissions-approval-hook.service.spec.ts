import { Test } from '@nestjs/testing';

import { ApplicationPostPermissionsApprovalHookService } from 'src/engine/core-modules/application/application-grant-role/services/application-post-permissions-approval-hook.service';
import { ApplicationLifecycleHookJob } from 'src/engine/core-modules/logic-function/logic-function-trigger/jobs/application-lifecycle-hook.job';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';

const WORKSPACE_ID = '20202020-1c25-4d02-bf25-6aeccf7ea419';
const APPLICATION_UNIVERSAL_IDENTIFIER = '20202020-7f1e-4b3a-9c2d-0a5b6c7d8e9f';
const POST_PERMISSIONS_APPROVAL_LOGIC_FUNCTION_ID =
  '20202020-3a4b-4c5d-8e6f-7a8b9c0d1e2f';

describe('ApplicationPostPermissionsApprovalHookService', () => {
  const messageQueueService = { add: jest.fn() };
  let service: ApplicationPostPermissionsApprovalHookService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        ApplicationPostPermissionsApprovalHookService,
        {
          provide: getQueueToken(MessageQueue.applicationLifecycleHookQueue),
          useValue: messageQueueService,
        },
      ],
    }).compile();

    service = module.get(ApplicationPostPermissionsApprovalHookService);
  });

  it('should enqueue the hook with the approved version', async () => {
    await service.enqueuePostPermissionsApprovalHook({
      workspaceId: WORKSPACE_ID,
      flatApplication: {
        universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        postPermissionsApprovalLogicFunctionId:
          POST_PERMISSIONS_APPROVAL_LOGIC_FUNCTION_ID,
      },
      approvedVersion: '2.0.0',
    });

    expect(messageQueueService.add).toHaveBeenCalledWith(
      ApplicationLifecycleHookJob.name,
      {
        logicFunctionId: POST_PERMISSIONS_APPROVAL_LOGIC_FUNCTION_ID,
        workspaceId: WORKSPACE_ID,
        payload: { approvedVersion: '2.0.0' },
      },
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        retryLimit: 3,
      }),
    );
  });

  it('should not enqueue anything when the application declares no hook', async () => {
    await service.enqueuePostPermissionsApprovalHook({
      workspaceId: WORKSPACE_ID,
      flatApplication: {
        universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        postPermissionsApprovalLogicFunctionId: null,
      },
      approvedVersion: '2.0.0',
    });

    expect(messageQueueService.add).not.toHaveBeenCalled();
  });

  it('should not throw when the hook cannot be enqueued', async () => {
    messageQueueService.add.mockRejectedValueOnce(new Error('Queue is down'));

    await expect(
      service.enqueuePostPermissionsApprovalHook({
        workspaceId: WORKSPACE_ID,
        flatApplication: {
          universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
          postPermissionsApprovalLogicFunctionId:
            POST_PERMISSIONS_APPROVAL_LOGIC_FUNCTION_ID,
        },
        approvedVersion: '2.0.0',
      }),
    ).resolves.toBeUndefined();
  });
});
