import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { ConnectedAccountProvider, EmailOperation } from 'twenty-shared/types';
import {
  EMAIL_DOCUMENT_SCHEMA_VERSION,
  EMPTY_EMAIL_DOCUMENT,
} from 'twenty-shared/utils';
import { WorkflowActionType } from 'twenty-shared/workflow';
import { DraftEmailTool } from 'src/engine/core-modules/tool/tools/email-tool/draft-email-tool';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { DraftEmailWorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/mail-sender/draft-email.workflow-action';
import { type WorkflowActionSettings } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action-settings.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { WorkflowRunStepLogWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run-step-log.workspace-service';

const baseSettings: WorkflowActionSettings = {
  outputSchema: {},
  errorHandlingOptions: {
    retryOnFailure: { value: 0 },
    continueOnFailure: { value: false },
  },
  input: {},
};

const buildDraftEmailStep = (input: Record<string, unknown>): WorkflowAction =>
  ({
    id: 'step-1',
    type: WorkflowActionType.DRAFT_EMAIL,
    name: 'Draft Email',
    valid: true,
    settings: { ...baseSettings, input },
  }) as WorkflowAction;

const WORKSPACE_MEMBER_ID = '20202020-2222-4222-8222-222222222222';
const USER_WORKSPACE_ID = '20202020-3333-4333-8333-333333333333';
const MEMBER_ACCOUNT_ID = '20202020-5555-4555-8555-555555555555';

describe('DraftEmailWorkflowAction', () => {
  let action: DraftEmailWorkflowAction;
  let mockDraftEmailTool: jest.Mocked<
    Pick<DraftEmailTool, 'execute' | 'executeWorkflowStep'>
  >;
  let mockSetStepLog: jest.Mock;
  let connectedAccountRepository: { find: jest.Mock };
  let userWorkspaceRepository: { findOne: jest.Mock };
  let workspaceMemberRepository: { findOne: jest.Mock };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockDraftEmailTool = {
      execute: jest.fn(),
      executeWorkflowStep: jest.fn().mockResolvedValue({
        result: { success: true },
        error: undefined,
      }),
    };
    mockSetStepLog = jest.fn();
    connectedAccountRepository = { find: jest.fn() };
    userWorkspaceRepository = { findOne: jest.fn() };
    workspaceMemberRepository = { findOne: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DraftEmailWorkflowAction,
        { provide: DraftEmailTool, useValue: mockDraftEmailTool },
        {
          provide: WorkflowRunStepLogWorkspaceService,
          useValue: { setStepLog: mockSetStepLog },
        },
        {
          provide: WorkflowExecutionContextService,
          useValue: {
            getExecutionContext: jest.fn().mockResolvedValue({
              authContext: { type: 'application' },
              initiator: { workspaceMemberId: null },
              application: { id: 'application-id' },
            }),
          },
        },
        {
          provide: WorkspaceOrmManager,
          useValue: {
            executeInWorkspaceContext: jest.fn((callback) => callback()),
            getRepositoryWithoutPermissionChecks: jest
              .fn()
              .mockReturnValue(workspaceMemberRepository),
          },
        },
        {
          provide: getRepositoryToken(ConnectedAccountEntity),
          useValue: connectedAccountRepository,
        },
        {
          provide: getRepositoryToken(UserWorkspaceEntity),
          useValue: userWorkspaceRepository,
        },
      ],
    }).compile();

    action = module.get(DraftEmailWorkflowAction);
  });

  it('runs the draft email tool and resolves variables in the body', async () => {
    await action.execute({
      currentStepId: 'step-1',
      steps: [
        buildDraftEmailStep({
          connectedAccountId: 'account-1',
          recipients: { to: 'test@example.com' },
          subject: 'Draft Test',
          body: JSON.stringify({
            type: 'doc',
            attrs: { schemaVersion: EMAIL_DOCUMENT_SCHEMA_VERSION },
            content: [
              { type: 'htmlDocument', attrs: { html: '{{trigger.name}}' } },
            ],
          }),
        }),
      ],
      context: { trigger: { name: 'John' } },
      runInfo: { workspaceId: 'workspace-1', workflowRunId: 'run-1' },
    });

    expect(mockDraftEmailTool.executeWorkflowStep).toHaveBeenCalledWith(
      expect.objectContaining({
        body: {
          type: 'doc',
          attrs: { schemaVersion: EMAIL_DOCUMENT_SCHEMA_VERSION },
          content: [{ type: 'htmlDocument', attrs: { html: 'John' } }],
        },
      }),
      expect.objectContaining({ workspaceId: 'workspace-1' }),
    );
  });

  it('drafts an empty document when the stored body is still blank', async () => {
    await action.execute({
      currentStepId: 'step-1',
      steps: [
        buildDraftEmailStep({
          connectedAccountId: 'account-1',
          recipients: { to: 'test@example.com' },
          subject: 'Draft Test',
          body: '  \n ',
        }),
      ],
      context: {},
      runInfo: { workspaceId: 'workspace-1', workflowRunId: 'run-1' },
    });

    expect(mockDraftEmailTool.executeWorkflowStep).toHaveBeenCalledWith(
      expect.objectContaining({ body: EMPTY_EMAIL_DOCUMENT }),
      expect.objectContaining({ workspaceId: 'workspace-1' }),
    );
  });

  it('persists a step log tagged with the DRAFT mode', async () => {
    await action.execute({
      currentStepId: 'step-1',
      steps: [
        buildDraftEmailStep({
          connectedAccountId: 'account-1',
          recipients: { to: 'test@example.com' },
          subject: 'Draft Test',
        }),
      ],
      context: {},
      runInfo: { workspaceId: 'workspace-1', workflowRunId: 'run-1' },
    });

    expect(mockSetStepLog).toHaveBeenCalledWith(
      expect.objectContaining({
        workflowRunId: 'run-1',
        workspaceId: 'workspace-1',
        stepId: 'step-1',
        stepLog: expect.objectContaining({
          details: expect.objectContaining({
            type: 'EMAIL',
            mode: EmailOperation.DRAFT,
          }),
        }),
      }),
    );
  });

  it('logs the resolved body when the draft fails', async () => {
    mockDraftEmailTool.executeWorkflowStep.mockResolvedValue({
      success: false,
      message: 'Failed',
      error: 'No connected account',
    });

    await action.execute({
      currentStepId: 'step-1',
      steps: [
        buildDraftEmailStep({
          connectedAccountId: 'account-1',
          recipients: { to: 'test@example.com' },
          subject: 'Draft Test',
          body: JSON.stringify({
            type: 'doc',
            attrs: { schemaVersion: EMAIL_DOCUMENT_SCHEMA_VERSION },
            content: [
              { type: 'htmlDocument', attrs: { html: 'Hi {{trigger.name}}' } },
            ],
          }),
        }),
      ],
      context: { trigger: { name: 'John' } },
      runInfo: { workspaceId: 'workspace-1', workflowRunId: 'run-1' },
    });

    const { bodyPreview } = mockSetStepLog.mock.calls[0][0].stepLog.details;

    expect(bodyPreview).toContain('Hi John');
    expect(bodyPreview).not.toContain('{{trigger.name}}');
  });

  describe('sender resolution', () => {
    const executeWithSender = (connectedAccountId: string) =>
      action.execute({
        currentStepId: 'step-1',
        steps: [
          buildDraftEmailStep({
            connectedAccountId,
            recipients: { to: 'test@example.com' },
            subject: 'Draft Test',
          }),
        ],
        context: {},
        runInfo: { workspaceId: 'workspace-1', workflowRunId: 'run-1' },
      });

    it("resolves a workspace member id to the member's first connected account", async () => {
      workspaceMemberRepository.findOne.mockResolvedValue({ userId: 'user-1' });
      userWorkspaceRepository.findOne.mockResolvedValue({
        id: USER_WORKSPACE_ID,
      });
      connectedAccountRepository.find.mockResolvedValue([
        {
          id: MEMBER_ACCOUNT_ID,
          provider: ConnectedAccountProvider.GOOGLE,
          connectionParameters: null,
        },
      ]);

      await executeWithSender(WORKSPACE_MEMBER_ID);

      expect(mockDraftEmailTool.executeWorkflowStep).toHaveBeenCalledWith(
        expect.objectContaining({ connectedAccountId: MEMBER_ACCOUNT_ID }),
        expect.any(Object),
      );
    });

    it('passes the id through unchanged when it is not a workspace member', async () => {
      workspaceMemberRepository.findOne.mockResolvedValue(null);

      await executeWithSender(WORKSPACE_MEMBER_ID);

      expect(connectedAccountRepository.find).not.toHaveBeenCalled();
      expect(mockDraftEmailTool.executeWorkflowStep).toHaveBeenCalledWith(
        expect.objectContaining({ connectedAccountId: WORKSPACE_MEMBER_ID }),
        expect.any(Object),
      );
    });

    it('throws when the workspace member has no connected account', async () => {
      workspaceMemberRepository.findOne.mockResolvedValue({ userId: 'user-1' });
      userWorkspaceRepository.findOne.mockResolvedValue({
        id: USER_WORKSPACE_ID,
      });
      connectedAccountRepository.find.mockResolvedValue([]);

      await expect(executeWithSender(WORKSPACE_MEMBER_ID)).rejects.toThrow(
        `Workspace member '${WORKSPACE_MEMBER_ID}' has no connected account that can draft email`,
      );
      expect(mockDraftEmailTool.executeWorkflowStep).not.toHaveBeenCalled();
    });
  });

  it('drafts in the account picked in the step without holding the run to its own mailboxes', async () => {
    await action.execute({
      currentStepId: 'step-1',
      steps: [
        buildDraftEmailStep({
          connectedAccountId: 'account-1',
          recipients: { to: 'test@example.com' },
          subject: 'Draft Test',
        }),
      ],
      context: {},
      runInfo: { workspaceId: 'workspace-1', workflowRunId: 'run-1' },
    });

    expect(mockDraftEmailTool.executeWorkflowStep).toHaveBeenCalledWith(
      expect.objectContaining({ connectedAccountId: 'account-1' }),
      expect.any(Object),
    );
    expect(mockDraftEmailTool.execute).not.toHaveBeenCalled();
  });

  it('throws when the current step is not a draft-email action', async () => {
    await expect(
      action.execute({
        currentStepId: 'step-1',
        steps: [
          {
            ...buildDraftEmailStep({
              connectedAccountId: 'account-1',
              recipients: { to: 'test@example.com' },
              subject: 'Wrong type',
            }),
            type: WorkflowActionType.SEND_EMAIL,
          } as WorkflowAction,
        ],
        context: {},
        runInfo: { workspaceId: 'workspace-1', workflowRunId: 'run-1' },
      }),
    ).rejects.toThrow('Step is not a draft-email action');

    expect(mockDraftEmailTool.executeWorkflowStep).not.toHaveBeenCalled();
  });
});
