import { Test } from '@nestjs/testing';

import { WorkflowActionType } from 'twenty-shared/workflow';

import { CoreWorkflowStepEmailSenderService } from 'src/engine/core-modules/workflow/services/core-workflow-step-email-sender.service';
import { ConnectedAccountMetadataService } from 'src/engine/metadata-modules/connected-account/connected-account-metadata.service';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkflowVersionStepException } from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { type WorkflowSendEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

// Save paths GraphQL cannot reach (no requester, archived accounts); the rest is in workflow-email-sender-ownership.integration-spec.ts

const WORKSPACE_ID = 'workspace-id';
const PERSONAL_ACCOUNT_ID = '20202020-0000-4000-8000-000000000001';
const WORKSPACE_ACCOUNT_ID = '20202020-0000-4000-8000-000000000002';
const ARCHIVED_ACCOUNT_ID = '20202020-0000-4000-8000-000000000003';

const ACCOUNTS: Pick<
  ConnectedAccountEntity,
  'id' | 'scope' | 'userWorkspaceId' | 'archivedAt'
>[] = [
  {
    id: PERSONAL_ACCOUNT_ID,
    scope: 'USER',
    userWorkspaceId: 'owner-id',
    archivedAt: null,
  },
  {
    id: WORKSPACE_ACCOUNT_ID,
    scope: 'WORKSPACE',
    userWorkspaceId: 'owner-id',
    archivedAt: null,
  },
  {
    id: ARCHIVED_ACCOUNT_ID,
    scope: 'WORKSPACE',
    userWorkspaceId: 'owner-id',
    archivedAt: new Date(),
  },
];

const buildSendEmailStep = (
  connectedAccountId: string,
): WorkflowSendEmailAction => ({
  id: 'step-id',
  name: 'Send Email',
  type: WorkflowActionType.SEND_EMAIL,
  valid: true,
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      continueOnFailure: { value: false },
      retryOnFailure: { value: 0 },
    },
    input: {
      connectedAccountId,
      recipients: { to: 'someone@example.com', cc: '', bcc: '' },
      subject: 'Hello',
      body: '',
    },
  },
});

describe('CoreWorkflowStepEmailSenderService', () => {
  const findByIds = jest.fn(({ ids }: { ids: string[] }) =>
    Promise.resolve(ACCOUNTS.filter((account) => ids.includes(account.id))),
  );
  let service: CoreWorkflowStepEmailSenderService;

  beforeEach(async () => {
    findByIds.mockClear();

    const module = await Test.createTestingModule({
      providers: [
        CoreWorkflowStepEmailSenderService,
        { provide: ConnectedAccountMetadataService, useValue: { findByIds } },
      ],
    }).compile();

    service = module.get(CoreWorkflowStepEmailSenderService);
  });

  const assertSender = ({
    connectedAccountId,
    requesterUserWorkspaceId,
  }: {
    connectedAccountId: string;
    requesterUserWorkspaceId: string | null;
  }) =>
    service.assertEmailSendersAreUsableOrThrow({
      workspaceId: WORKSPACE_ID,
      previousSteps: null,
      steps: [buildSendEmailStep(connectedAccountId)],
      requesterUserWorkspaceId,
    });

  it('accepts only workspace accounts when no member saves the step', async () => {
    await expect(
      assertSender({
        connectedAccountId: WORKSPACE_ACCOUNT_ID,
        requesterUserWorkspaceId: null,
      }),
    ).resolves.toBeUndefined();
    await expect(
      assertSender({
        connectedAccountId: PERSONAL_ACCOUNT_ID,
        requesterUserWorkspaceId: null,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('rejects an archived account', async () => {
    await expect(
      assertSender({
        connectedAccountId: ARCHIVED_ACCOUNT_ID,
        requesterUserWorkspaceId: 'owner-id',
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('does not look up a variable sender', async () => {
    await expect(
      assertSender({
        connectedAccountId: '{{trigger.object.ownerId}}',
        requesterUserWorkspaceId: null,
      }),
    ).resolves.toBeUndefined();
    expect(findByIds).not.toHaveBeenCalled();
  });

  it('looks up every changed sender in one query', async () => {
    await service.assertEmailSendersAreUsableOrThrow({
      workspaceId: WORKSPACE_ID,
      previousSteps: null,
      steps: [
        { ...buildSendEmailStep(WORKSPACE_ACCOUNT_ID), id: 'first-step' },
        { ...buildSendEmailStep(WORKSPACE_ACCOUNT_ID), id: 'second-step' },
      ],
      requesterUserWorkspaceId: null,
    });

    expect(findByIds).toHaveBeenCalledTimes(1);
    expect(findByIds).toHaveBeenCalledWith({
      ids: [WORKSPACE_ACCOUNT_ID],
      workspaceId: WORKSPACE_ID,
    });
  });
});
