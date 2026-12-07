import { ConnectedAccountProvider } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { type WorkflowEmailStepSenderAccount } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-email-step-sender-account.type';
import { getWorkflowEmailStepSenderIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-workflow-email-step-sender-issues.util';
import {
  type WorkflowDraftEmailAction,
  type WorkflowEmptyAction,
  type WorkflowSendEmailAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const GMAIL_COMPOSE_SCOPE = 'https://www.googleapis.com/auth/gmail.compose';

const buildEmailStep = ({
  type,
  connectedAccountId,
}: {
  type: WorkflowActionType.SEND_EMAIL | WorkflowActionType.DRAFT_EMAIL;
  connectedAccountId: string;
}): WorkflowSendEmailAction | WorkflowDraftEmailAction => ({
  id: 'step-1',
  name: 'Follow up',
  type,
  valid: true,
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
    input: {
      connectedAccountId,
      recipients: { to: 'tomas@example.com' },
      subject: 'Following up',
      body: '',
    },
  },
});

const emptyStep: WorkflowEmptyAction = {
  id: 'step-2',
  name: 'Placeholder',
  type: WorkflowActionType.EMPTY,
  valid: true,
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
    input: {},
  },
};

const buildConnectedAccount = (
  overrides: Partial<WorkflowEmailStepSenderAccount>,
): WorkflowEmailStepSenderAccount => ({
  id: 'account-1',
  handle: 'jane@example.com',
  provider: ConnectedAccountProvider.GOOGLE,
  scopes: [GMAIL_COMPOSE_SCOPE],
  connectionParameters: null,
  archivedAt: null,
  ...overrides,
});

const messagesFor = ({
  type,
  connectedAccountId,
  connectedAccounts,
}: {
  type: WorkflowActionType.SEND_EMAIL | WorkflowActionType.DRAFT_EMAIL;
  connectedAccountId: string;
  connectedAccounts: WorkflowEmailStepSenderAccount[];
}): string[] =>
  getWorkflowEmailStepSenderIssues({
    steps: [buildEmailStep({ type, connectedAccountId })],
    connectedAccounts,
  }).map(({ message }) => message);

describe('getWorkflowEmailStepSenderIssues', () => {
  it('should accept a draft step whose mailbox can save drafts', () => {
    expect(
      messagesFor({
        type: WorkflowActionType.DRAFT_EMAIL,
        connectedAccountId: 'account-1',
        connectedAccounts: [buildConnectedAccount({})],
      }),
    ).toEqual([]);
  });

  it('should report a draft step whose mailbox lacks draft permission', () => {
    const issues = getWorkflowEmailStepSenderIssues({
      steps: [
        buildEmailStep({
          type: WorkflowActionType.DRAFT_EMAIL,
          connectedAccountId: 'account-1',
        }),
      ],
      connectedAccounts: [buildConnectedAccount({ scopes: [] })],
    });

    expect(issues).toEqual([
      {
        severity: 'error',
        code: 'EMAIL_STEP_SENDER_UNAVAILABLE',
        stepId: 'step-1',
        message:
          'Step "Follow up" cannot save drafts in jane@example.com. This mailbox was connected without permission to create drafts. Its owner has to reauthorize it, which the Draft Email step offers in the workflow editor.',
      },
    ]);
  });

  it('should accept a send step using a mailbox that lacks draft permission', () => {
    expect(
      messagesFor({
        type: WorkflowActionType.SEND_EMAIL,
        connectedAccountId: 'account-1',
        connectedAccounts: [buildConnectedAccount({ scopes: [] })],
      }),
    ).toEqual([]);
  });

  it('should report a draft step saved in an email group', () => {
    expect(
      messagesFor({
        type: WorkflowActionType.DRAFT_EMAIL,
        connectedAccountId: 'account-1',
        connectedAccounts: [
          buildConnectedAccount({
            handle: 'support@example.com',
            provider: ConnectedAccountProvider.EMAIL_GROUP,
            scopes: null,
          }),
        ],
      }),
    ).toEqual([
      'Step "Follow up" cannot save drafts in support@example.com. This kind of mailbox can send email but cannot save drafts.',
    ]);
  });

  it('should report a step whose mailbox is disconnected', () => {
    expect(
      messagesFor({
        type: WorkflowActionType.SEND_EMAIL,
        connectedAccountId: 'account-1',
        connectedAccounts: [buildConnectedAccount({ archivedAt: new Date() })],
      }),
    ).toEqual([
      'Step "Follow up" uses the mailbox jane@example.com, which is disconnected: reconnect it or choose another mailbox in the step.',
    ]);
  });

  it('should report a draft step without sender when no mailbox can save drafts', () => {
    expect(
      messagesFor({
        type: WorkflowActionType.DRAFT_EMAIL,
        connectedAccountId: '',
        connectedAccounts: [buildConnectedAccount({ scopes: [] })],
      }),
    ).toEqual([
      'Step "Follow up" has no sender, and no mailbox connected to this workspace can save drafts: connect one under Settings, Apps preferences, or reauthorize a connected one, then choose it in the step.',
    ]);
  });

  it('should report a send step without sender in a workspace without mailbox', () => {
    expect(
      messagesFor({
        type: WorkflowActionType.SEND_EMAIL,
        connectedAccountId: '',
        connectedAccounts: [],
      }),
    ).toEqual([
      'Step "Follow up" has no sender, and no mailbox connected to this workspace can send email: connect one under Settings, Apps preferences, or reauthorize a connected one, then choose it in the step.',
    ]);
  });

  it('should accept a step without sender when a mailbox can run it', () => {
    expect(
      messagesFor({
        type: WorkflowActionType.DRAFT_EMAIL,
        connectedAccountId: '',
        connectedAccounts: [buildConnectedAccount({})],
      }),
    ).toEqual([]);
  });

  it('should leave a variable sender to the run', () => {
    expect(
      messagesFor({
        type: WorkflowActionType.DRAFT_EMAIL,
        connectedAccountId: '{{trigger.properties.after.ownerId}}',
        connectedAccounts: [],
      }),
    ).toEqual([]);
  });

  it('should leave a sender this workspace does not list to the run', () => {
    expect(
      messagesFor({
        type: WorkflowActionType.DRAFT_EMAIL,
        connectedAccountId: 'workspace-member-id',
        connectedAccounts: [buildConnectedAccount({ scopes: [] })],
      }),
    ).toEqual([]);
  });

  it('should ignore steps that are not email steps', () => {
    expect(
      getWorkflowEmailStepSenderIssues({
        steps: [emptyStep],
        connectedAccounts: [],
      }),
    ).toEqual([]);
  });
});
