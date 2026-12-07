import { WorkflowActionType } from 'twenty-shared/workflow';

import { CoreWorkflowStepEmailSenderService } from 'src/engine/core-modules/workflow/services/core-workflow-step-email-sender.service';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkflowVersionStepException } from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const WORKSPACE_ID = 'workspace-id';
const REQUESTER_ID = 'requester-user-workspace-id';
const OWN_ACCOUNT_ID = '20202020-0000-4000-8000-000000000001';
const OTHER_MEMBER_ACCOUNT_ID = '20202020-0000-4000-8000-000000000002';

type ConnectedAccountFixture = Pick<
  ConnectedAccountEntity,
  'id' | 'scope' | 'userWorkspaceId'
>;

const ACCOUNTS: ConnectedAccountFixture[] = [
  { id: OWN_ACCOUNT_ID, scope: 'USER', userWorkspaceId: REQUESTER_ID },
  {
    id: OTHER_MEMBER_ACCOUNT_ID,
    scope: 'USER',
    userWorkspaceId: 'other-user-workspace-id',
  },
];

const buildEmailStep = ({
  connectedAccountId,
  subject = 'Hello',
  type = WorkflowActionType.SEND_EMAIL,
}: {
  connectedAccountId: string;
  subject?: string;
  type?: WorkflowActionType.SEND_EMAIL | WorkflowActionType.DRAFT_EMAIL;
}) =>
  ({
    id: 'step-id',
    name: 'Send Email',
    type,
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
        subject,
        body: '',
      },
    },
  }) as WorkflowAction;

const buildService = () => {
  const connectedAccountRepository = {
    findOne: jest.fn(({ where }: { where: { id: string } }) =>
      Promise.resolve(
        ACCOUNTS.find((account) => account.id === where.id) ?? null,
      ),
    ),
  };

  return {
    service: new CoreWorkflowStepEmailSenderService(
      connectedAccountRepository as never,
    ),
    connectedAccountRepository,
  };
};

describe('CoreWorkflowStepEmailSenderService', () => {
  it("accepts the requester's own account", async () => {
    const { service } = buildService();

    await expect(
      service.assertEmailSendersAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: [buildEmailStep({ connectedAccountId: '' })],
        steps: [buildEmailStep({ connectedAccountId: OWN_ACCOUNT_ID })],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).resolves.toBeUndefined();
  });

  it("rejects another member's account, for drafts too", async () => {
    const { service } = buildService();

    for (const type of [
      WorkflowActionType.SEND_EMAIL,
      WorkflowActionType.DRAFT_EMAIL,
    ] as const) {
      await expect(
        service.assertEmailSendersAreUsableOrThrow({
          workspaceId: WORKSPACE_ID,
          previousSteps: null,
          steps: [
            buildEmailStep({
              connectedAccountId: OTHER_MEMBER_ACCOUNT_ID,
              type,
            }),
          ],
          requesterUserWorkspaceId: REQUESTER_ID,
        }),
      ).rejects.toBeInstanceOf(WorkflowVersionStepException);
    }
  });

  it('rejects an unknown account and a personal account saved without a user', async () => {
    const { service } = buildService();

    await expect(
      service.assertEmailSendersAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [
          buildEmailStep({
            connectedAccountId: '20202020-0000-4000-8000-000000000099',
          }),
        ],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
    await expect(
      service.assertEmailSendersAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [buildEmailStep({ connectedAccountId: OWN_ACCOUNT_ID })],
        requesterUserWorkspaceId: null,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it("lets another member edit a step that keeps someone else's sender", async () => {
    const { service, connectedAccountRepository } = buildService();

    await expect(
      service.assertEmailSendersAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: [
          buildEmailStep({ connectedAccountId: OTHER_MEMBER_ACCOUNT_ID }),
        ],
        steps: [
          buildEmailStep({
            connectedAccountId: OTHER_MEMBER_ACCOUNT_ID,
            subject: 'Updated',
          }),
        ],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).resolves.toBeUndefined();
    expect(connectedAccountRepository.findOne).not.toHaveBeenCalled();
  });

  it("rejects switching back to another member's account the step no longer holds", async () => {
    const { service } = buildService();

    await expect(
      service.assertEmailSendersAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: [buildEmailStep({ connectedAccountId: OWN_ACCOUNT_ID })],
        steps: [
          buildEmailStep({ connectedAccountId: OTHER_MEMBER_ACCOUNT_ID }),
        ],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).rejects.toBeInstanceOf(WorkflowVersionStepException);
  });

  it('accepts a variable sender, which resolves to a member at run time', async () => {
    const { service, connectedAccountRepository } = buildService();

    await expect(
      service.assertEmailSendersAreUsableOrThrow({
        workspaceId: WORKSPACE_ID,
        previousSteps: null,
        steps: [
          buildEmailStep({ connectedAccountId: '{{trigger.object.ownerId}}' }),
        ],
        requesterUserWorkspaceId: REQUESTER_ID,
      }),
    ).resolves.toBeUndefined();
    expect(connectedAccountRepository.findOne).not.toHaveBeenCalled();
  });
});
