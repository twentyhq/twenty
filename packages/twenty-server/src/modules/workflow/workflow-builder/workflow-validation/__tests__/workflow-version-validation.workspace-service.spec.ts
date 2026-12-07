import { Test } from '@nestjs/testing';

import { ConnectedAccountProvider } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { WorkflowVersionValidationException } from 'src/modules/workflow/workflow-builder/workflow-validation/exceptions/workflow-version-validation.exception';
import { WorkflowVersionValidationWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-validation/workflow-version-validation.workspace-service';
import { type WorkflowDraftEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  type WorkflowCronTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const GMAIL_COMPOSE_SCOPE = 'https://www.googleapis.com/auth/gmail.compose';
const DRAFT_STEP_ID = '5d9f3c0e-52e6-4a55-9d0a-3f0a0d0d6a01';
const CONNECTED_ACCOUNT_ID = '0f6f2f0e-6a4f-4d55-8a4e-0f4b6f2c7a02';

const buildTrigger = ({
  outputSchema = {},
  nextStepIds = [DRAFT_STEP_ID],
}: {
  outputSchema?: WorkflowCronTrigger['settings']['outputSchema'];
  nextStepIds?: string[];
} = {}): WorkflowCronTrigger => ({
  name: 'Every Monday',
  type: WorkflowTriggerType.CRON,
  settings: { type: 'CUSTOM', pattern: '0 9 * * 1', outputSchema },
  nextStepIds,
});

const buildDraftStep = (
  recipient = 'tomas@example.com',
): WorkflowDraftEmailAction => ({
  id: DRAFT_STEP_ID,
  name: 'Draft follow-up',
  type: WorkflowActionType.DRAFT_EMAIL,
  valid: true,
  nextStepIds: [],
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
    input: {
      connectedAccountId: CONNECTED_ACCOUNT_ID,
      recipients: { to: recipient },
      subject: 'Following up',
      body: '',
    },
  },
});

const draftCapableConnectedAccount = {
  id: CONNECTED_ACCOUNT_ID,
  handle: 'jane@example.com',
  provider: ConnectedAccountProvider.GOOGLE,
  scopes: [GMAIL_COMPOSE_SCOPE],
  connectionParameters: null,
  archivedAt: null,
};

describe('WorkflowVersionValidationWorkspaceService', () => {
  let findAllForWorkflowStepResolution: jest.Mock;
  let service: WorkflowVersionValidationWorkspaceService;

  const assertActivable = () =>
    service.assertWorkflowVersionIsActivableOrThrow({
      workspaceId: 'workspace-1',
      trigger: buildTrigger(),
      steps: [buildDraftStep()],
    });

  beforeEach(async () => {
    findAllForWorkflowStepResolution = jest.fn();

    const module = await Test.createTestingModule({
      providers: [
        WorkflowVersionValidationWorkspaceService,
        { provide: WorkflowMetadataReadService, useValue: {} },
        {
          provide: ConnectedAccountMetadataService,
          useValue: { findAllForWorkflowStepResolution },
        },
      ],
    }).compile();

    service = module.get(WorkflowVersionValidationWorkspaceService);
  });

  it('should let a draft email workflow activate when its mailbox can save drafts', async () => {
    findAllForWorkflowStepResolution.mockResolvedValue([
      draftCapableConnectedAccount,
    ]);

    await expect(assertActivable()).resolves.toBeUndefined();
    expect(findAllForWorkflowStepResolution).toHaveBeenCalledTimes(1);
    expect(findAllForWorkflowStepResolution).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
    });
  });

  it('should refuse to activate a draft email workflow whose mailbox lacks draft permission', async () => {
    findAllForWorkflowStepResolution.mockResolvedValue([
      {
        id: CONNECTED_ACCOUNT_ID,
        handle: 'jane@example.com',
        provider: ConnectedAccountProvider.GOOGLE,
        scopes: [],
        connectionParameters: null,
        archivedAt: null,
      },
    ]);

    const activation = assertActivable();

    await expect(activation).rejects.toBeInstanceOf(
      WorkflowVersionValidationException,
    );
    await expect(activation).rejects.toMatchObject({
      issues: [
        {
          code: 'EMAIL_STEP_SENDER_UNAVAILABLE',
          stepId: DRAFT_STEP_ID,
          message: expect.stringContaining(
            'cannot save drafts in jane@example.com',
          ),
        },
      ],
    });
  });

  it('should report a variable pointing at a value its step does not output without refusing activation', async () => {
    findAllForWorkflowStepResolution.mockResolvedValue([
      draftCapableConnectedAccount,
    ]);

    const { blockingIssues, unresolvedVariableIssues } =
      await service.findActivationIssues({
        workspaceId: 'workspace-1',
        trigger: buildTrigger({
          outputSchema: {
            scheduledAt: {
              isLeaf: true,
              type: 'string',
              label: 'Scheduled at',
              value: '2026-12-07T09:00:00.000Z',
            },
          },
        }),
        steps: [buildDraftStep('{{trigger.contact.email}}')],
      });

    expect(blockingIssues).toEqual([]);
    expect(unresolvedVariableIssues).toEqual([
      expect.objectContaining({
        code: 'VARIABLE_PATH_NOT_FOUND',
        stepId: DRAFT_STEP_ID,
        path: 'trigger.contact.email',
      }),
    ]);
  });

  it('should not read connected accounts for a workflow without email step', async () => {
    await service
      .assertWorkflowVersionIsActivableOrThrow({
        workspaceId: 'workspace-1',
        trigger: buildTrigger({ nextStepIds: [] }),
        steps: [],
      })
      .catch(() => undefined);

    expect(findAllForWorkflowStepResolution).not.toHaveBeenCalled();
  });
});
