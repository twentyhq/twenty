import {
  type WorkflowDraftEmailAction,
  type WorkflowSendEmailAction,
} from '@/workflow/types/Workflow';
import { serializePlainTextAsAdvancedTextEditorDocument } from '@/advanced-text-editor/utils/serializePlainTextAsAdvancedTextEditorDocument';
import { WorkflowEditActionEmailBase } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowEditActionEmailBase';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { HttpResponse, graphql } from 'msw';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { WorkflowStepActionDrawerDecorator } from '~/testing/decorators/WorkflowStepActionDrawerDecorator';
import { WorkflowStepDecorator } from '~/testing/decorators/WorkflowStepDecorator';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedApolloClient } from '~/testing/mockedApolloClient';
import { mockedUserData } from '~/testing/mock-data/users';
import { getWorkflowNodeIdMock } from '~/testing/mock-data/workflow';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';

const MOCK_CONNECTED_ACCOUNT_ID = '20202020-9ac0-4390-9a1a-ab4d2c4e1bb7';

const mockedConnectedAccounts = [
  {
    id: MOCK_CONNECTED_ACCOUNT_ID,
    handle: 'tim@apple.dev',
    provider: 'google',
    authFailedAt: null,
    authFailedReason: null,
    archivedAt: null,
    scopes: ['email', 'calendar'],
    handleAliases: ['sales@apple.dev'],
    lastSignedInAt: null,
    userWorkspaceId: '20202020-0687-4c41-b707-ed1bfca972a7',
    connectionProviderId: null,
    applicationId: null,
    name: 'Tim Apple',
    scope: 'USER',
    lastCredentialsRefreshedAt: null,
    connectionParameters: null,
    createdAt: '2026-02-27T01:17:25.392Z',
    updatedAt: '2026-02-27T01:17:25.392Z',
  },
];

const SHARED_INBOX_ACCOUNT = {
  ...mockedConnectedAccounts[0],
  id: '20202020-9ac0-4390-9a1a-ab4d2c4e1bb8',
  handle: 'support@apple.dev',
  provider: 'email_group',
  handleAliases: null,
  name: null,
  scope: 'WORKSPACE',
};

const DEFAULT_SEND_EMAIL_ACTION: WorkflowSendEmailAction = {
  id: getWorkflowNodeIdMock(),
  name: 'Send Email',
  type: 'SEND_EMAIL',
  valid: false,
  settings: {
    input: {
      connectedAccountId: '',
      recipients: {
        to: '',
        cc: '',
        bcc: '',
      },
      subject: '',
      body: '',
      files: [],
      inReplyTo: '',
    },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: {
        value: 0,
      },
      continueOnFailure: {
        value: false,
      },
    },
  },
};

const CONFIGURED_SEND_EMAIL_ACTION: WorkflowSendEmailAction = {
  id: getWorkflowNodeIdMock(),
  name: 'Send Welcome Email',
  type: 'SEND_EMAIL',
  valid: true,
  settings: {
    input: {
      connectedAccountId: MOCK_CONNECTED_ACCOUNT_ID,
      recipients: {
        to: 'test@twenty.com',
        cc: '',
        bcc: '',
      },
      subject: 'Welcome to Twenty!',
      body: serializePlainTextAsAdvancedTextEditorDocument(
        'Dear Tim,\n\nWelcome to Twenty! We are excited to have you on board.\n\nBest regards,\nThe Team',
      ),
      files: [],
      inReplyTo: '',
    },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: {
        value: 3,
      },
      continueOnFailure: {
        value: false,
      },
    },
  },
};

const DEFAULT_DRAFT_EMAIL_ACTION: WorkflowDraftEmailAction = {
  id: getWorkflowNodeIdMock(),
  name: 'Draft Email',
  type: 'DRAFT_EMAIL',
  valid: false,
  settings: {
    input: {
      connectedAccountId: '',
      recipients: {
        to: '',
        cc: '',
        bcc: '',
      },
      subject: '',
      body: '',
      files: [],
      inReplyTo: '',
    },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: {
        value: 0,
      },
      continueOnFailure: {
        value: false,
      },
    },
  },
};

const OWN_ACCOUNT_DRAFT_EMAIL_ACTION: WorkflowDraftEmailAction = {
  ...DEFAULT_DRAFT_EMAIL_ACTION,
  settings: {
    ...DEFAULT_DRAFT_EMAIL_ACTION.settings,
    input: {
      ...DEFAULT_DRAFT_EMAIL_ACTION.settings.input,
      connectedAccountId: MOCK_CONNECTED_ACCOUNT_ID,
    },
  },
};

const VARIABLE_SENDER_SEND_EMAIL_ACTION: WorkflowSendEmailAction = {
  id: getWorkflowNodeIdMock(),
  name: 'Send Email',
  type: 'SEND_EMAIL',
  valid: true,
  settings: {
    input: {
      connectedAccountId: '{{trigger._metadata.workspaceMemberId}}',
      recipients: {
        to: 'test@twenty.com',
        cc: '',
        bcc: '',
      },
      subject: 'Welcome to Twenty!',
      body: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      files: [],
      inReplyTo: '',
    },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: {
        value: 0,
      },
      continueOnFailure: {
        value: false,
      },
    },
  },
};

const VARIABLE_SENDER_DRAFT_EMAIL_ACTION: WorkflowDraftEmailAction = {
  id: getWorkflowNodeIdMock(),
  name: 'Draft Email',
  type: 'DRAFT_EMAIL',
  valid: true,
  settings: {
    input: {
      connectedAccountId: '{{trigger._metadata.workspaceMemberId}}',
      recipients: {
        to: 'test@twenty.com',
        cc: '',
        bcc: '',
      },
      subject: 'Welcome to Twenty!',
      body: serializePlainTextAsAdvancedTextEditorDocument('Hello'),
      files: [],
      inReplyTo: '',
    },
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: {
        value: 0,
      },
      continueOnFailure: {
        value: false,
      },
    },
  },
};

const buildMswHandlers = (myConnectedAccounts: object[]) => [
  ...graphqlMocks.handlers,
  graphql.query('MyConnectedAccounts', () => {
    return HttpResponse.json({
      data: {
        myConnectedAccounts,
      },
    });
  }),
  graphql.query('WorkflowStepConnectedAccountHandle', () => {
    return HttpResponse.json({
      data: {
        workflowStepConnectedAccountHandle: null,
      },
    });
  }),
  graphql.query('MyMessageChannels', () => {
    return HttpResponse.json({
      data: {
        myMessageChannels: [],
      },
    });
  }),
  graphql.query('MyCalendarChannels', () => {
    return HttpResponse.json({
      data: {
        myCalendarChannels: [],
      },
    });
  }),
];

const meta: Meta<typeof WorkflowEditActionEmailBase> = {
  title: 'Modules/Workflow/Actions/Email/EditAction',
  component: WorkflowEditActionEmailBase,
  parameters: {
    msw: {
      handlers: buildMswHandlers(mockedConnectedAccounts),
    },
  },
  args: {
    action: DEFAULT_SEND_EMAIL_ACTION,
  },
  decorators: [
    WorkflowStepActionDrawerDecorator,
    WorkflowStepDecorator,
    ComponentDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
    MemoryRouterDecorator,
    WorkspaceDecorator,
  ],
};

export default meta;

type Story = StoryObj<typeof WorkflowEditActionEmailBase>;

export const Default: Story = {
  args: {
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('From')).toBeVisible();
    expect(await canvas.findByText('To')).toBeVisible();
    expect(await canvas.findByText('Subject')).toBeVisible();
    expect(await canvas.findByText('Body')).toBeVisible();
    for (const field of ['CC', 'BCC', 'In-Reply-To']) {
      await userEvent.click(
        await canvas.findByRole('button', { name: 'Advanced options' }),
      );
      await userEvent.click(
        await screen.findByRole('menuitem', { name: `Add ${field}` }),
      );

      expect(await canvas.findByText(field)).toBeVisible();
      await waitFor(() => {
        expect(
          screen.queryByRole('menu', { name: 'Advanced options' }),
        ).not.toBeInTheDocument();
      });
    }

    expect(
      canvas.queryByRole('button', { name: 'Advanced options' }),
    ).not.toBeInTheDocument();
  },
};

export const Configured: Story = {
  args: {
    action: CONFIGURED_SEND_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('From')).toBeVisible();
    expect(await canvas.findByText('To')).toBeVisible();

    const emailInput = await canvas.findByText('test@twenty.com');
    expect(emailInput).toBeVisible();

    const subjectInput = await canvas.findByText('Welcome to Twenty!');
    expect(subjectInput).toBeVisible();

    await userEvent.click(canvas.getByText('tim@apple.dev'));

    const dropdown = within(canvasElement.ownerDocument.body);

    expect(await dropdown.findByText('Add account')).toBeVisible();
  },
};

export const WithoutConnectedAccountsPermission: Story = {
  args: {
    action: CONFIGURED_SEND_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  parameters: {
    currentUserWorkspace: {
      ...mockedUserData.currentUserWorkspace,
      permissionFlags: [],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('tim@apple.dev'));

    const dropdown = within(canvasElement.ownerDocument.body);
    const accountAlias = await dropdown.findByText('sales@apple.dev');

    expect(accountAlias).toBeVisible();
    expect(dropdown.queryByText('Add account')).not.toBeInTheDocument();

    await userEvent.click(accountAlias);

    expect(await canvas.findByText('sales@apple.dev')).toBeVisible();
  },
};

const isolateConnectedAccountsCache = () => {
  const evictConnectedAccounts = () => {
    mockedApolloClient.cache.evict({ fieldName: 'myConnectedAccounts' });
  };

  evictConnectedAccounts();

  return evictConnectedAccounts;
};

const SHARED_INBOX_PARAMETERS = {
  msw: {
    handlers: buildMswHandlers([
      ...mockedConnectedAccounts,
      SHARED_INBOX_ACCOUNT,
    ]),
  },
};

export const SharedInboxSender: Story = {
  args: {
    action: CONFIGURED_SEND_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  beforeEach: isolateConnectedAccountsCache,
  parameters: SHARED_INBOX_PARAMETERS,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('tim@apple.dev'));

    expect(await screen.findByText('Shared inbox')).toBeVisible();

    await userEvent.click(screen.getByText('support@apple.dev'));

    expect(await canvas.findByText(/support@apple\.dev/)).toBeVisible();
  },
};

export const DraftEmailWithoutSharedInbox: Story = {
  args: {
    action: OWN_ACCOUNT_DRAFT_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  beforeEach: isolateConnectedAccountsCache,
  parameters: SHARED_INBOX_PARAMETERS,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('tim@apple.dev'));

    expect(await screen.findByText('sales@apple.dev')).toBeVisible();
    expect(screen.queryByText('support@apple.dev')).not.toBeInTheDocument();
  },
};

export const DisconnectedSender: Story = {
  args: {
    action: CONFIGURED_SEND_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  beforeEach: isolateConnectedAccountsCache,
  parameters: {
    msw: {
      handlers: buildMswHandlers(
        mockedConnectedAccounts.map((connectedAccount) => ({
          ...connectedAccount,
          archivedAt: '2026-12-01T00:00:00.000Z',
        })),
      ),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText('This account is disconnected.'),
    ).toBeVisible();
    expect(
      await canvas.findByRole('button', { name: 'Reconnect' }),
    ).toBeVisible();
  },
};

export const DraftEmail: Story = {
  args: {
    action: DEFAULT_DRAFT_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('From')).toBeVisible();
    expect(await canvas.findByText('To')).toBeVisible();
    expect(await canvas.findByText('Subject')).toBeVisible();
    expect(await canvas.findByText('Body')).toBeVisible();
    expect(await canvas.findByText('Advanced options')).toBeVisible();
  },
};

export const DraftEmailMissingScopes: Story = {
  args: {
    action: OWN_ACCOUNT_DRAFT_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText('Missing email draft permission.'),
    ).toBeVisible();
    expect(
      await canvas.findByRole('button', { name: 'Reauthorize' }),
    ).toBeVisible();
  },
};

export const DraftEmailMissingScopesWithoutPermission: Story = {
  args: {
    action: OWN_ACCOUNT_DRAFT_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  parameters: {
    currentUserWorkspace: {
      ...mockedUserData.currentUserWorkspace,
      permissionFlags: [],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByText(
        'Ask a workspace admin for the User Apps permission to reconnect this account.',
      ),
    ).toBeVisible();
    expect(
      canvas.queryByRole('button', { name: 'Reauthorize' }),
    ).not.toBeInTheDocument();
  },
};

export const VariableSender: Story = {
  args: {
    action: VARIABLE_SENDER_DRAFT_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('From')).toBeVisible();
    expect(await canvas.findByLabelText('Remove variable')).toBeInTheDocument();
    expect(
      await canvas.findByText(
        'Pick an address to send from or set a workspace member as variable',
      ),
    ).toBeVisible();
  },
};

export const VariableSenderSendEmail: Story = {
  args: {
    action: VARIABLE_SENDER_SEND_EMAIL_ACTION,
    actionOptions: {
      onActionUpdate: fn(),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('From')).toBeVisible();
    expect(await canvas.findByLabelText('Remove variable')).toBeInTheDocument();
    expect(
      await canvas.findByText(
        'Pick an address to send from or set a workspace member as variable',
      ),
    ).toBeVisible();
  },
};

export const ReadOnly: Story = {
  args: {
    action: CONFIGURED_SEND_EMAIL_ACTION,
    actionOptions: { readonly: true },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Subject')).toBeVisible();
    expect(
      canvas.queryByRole('button', { name: 'Advanced options' }),
    ).not.toBeInTheDocument();
  },
};
