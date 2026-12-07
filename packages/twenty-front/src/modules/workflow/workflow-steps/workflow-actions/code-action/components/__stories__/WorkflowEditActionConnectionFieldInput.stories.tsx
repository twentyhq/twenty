import { WorkflowEditActionConnectionFieldInput } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowEditActionConnectionFieldInput';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { WorkspaceDecorator } from '~/testing/decorators/WorkspaceDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';

const APPLICATION_ID = mockCurrentWorkspace.installedApplications[0].id;
const LINKEDIN_PROVIDER_ID = '20202020-0000-4000-8000-00000000c001';
const WHATSAPP_PROVIDER_ID = '20202020-0000-4000-8000-00000000c002';
const LINKEDIN_PROVIDER_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-00000000c011';
const WHATSAPP_PROVIDER_UNIVERSAL_IDENTIFIER =
  '20202020-0000-4000-8000-00000000c012';

const buildConnectedAccount = ({
  id,
  name,
  connectionProviderId,
  scope,
}: {
  id: string;
  name: string;
  connectionProviderId: string;
  scope: 'USER' | 'WORKSPACE';
}) => ({
  __typename: 'ConnectedAccountPublicDTO',
  id,
  handle: `${name.toLowerCase().replace(/ /g, '-')}@example.com`,
  provider: ConnectedAccountProvider.APP,
  authFailedAt: null,
  authFailedReason: null,
  archivedAt: null,
  scopes: null,
  handleAliases: null,
  lastSignedInAt: null,
  userWorkspaceId: scope === 'USER' ? 'user-workspace-id' : null,
  connectionProviderId,
  applicationId: APPLICATION_ID,
  name,
  scope,
  lastCredentialsRefreshedAt: null,
  connectionParameters: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const buildConnectionProvider = ({
  id,
  universalIdentifier,
  name,
}: {
  id: string;
  universalIdentifier: string;
  name: string;
}) => ({
  __typename: 'ApplicationConnectionProvider',
  id,
  universalIdentifier,
  applicationId: APPLICATION_ID,
  type: 'custom',
  name,
  displayName: name,
  scope: 'WORKSPACE',
  logoUrl: null,
  hasConnectionCheck: false,
  oauth: null,
});

const meta: Meta<typeof WorkflowEditActionConnectionFieldInput> = {
  title: 'Modules/Workflow/Actions/Code/ConnectionFieldInput',
  component: WorkflowEditActionConnectionFieldInput,
  decorators: [ComponentDecorator, WorkspaceDecorator],
  args: {
    label: 'Send from',
    applicationId: APPLICATION_ID,
    connectionProviderUniversalIdentifier:
      LINKEDIN_PROVIDER_UNIVERSAL_IDENTIFIER,
    connectionId: undefined,
    onChange: fn(),
  },
  parameters: {
    msw: {
      handlers: [
        graphql.query('MyConnectedAccounts', () =>
          HttpResponse.json({
            data: {
              myConnectedAccounts: [
                buildConnectedAccount({
                  id: '20202020-0000-4000-8000-00000000a001',
                  name: 'My LinkedIn',
                  connectionProviderId: LINKEDIN_PROVIDER_ID,
                  scope: 'USER',
                }),
                buildConnectedAccount({
                  id: '20202020-0000-4000-8000-00000000a002',
                  name: 'Team LinkedIn',
                  connectionProviderId: LINKEDIN_PROVIDER_ID,
                  scope: 'WORKSPACE',
                }),
                buildConnectedAccount({
                  id: '20202020-0000-4000-8000-00000000a003',
                  name: 'My WhatsApp',
                  connectionProviderId: WHATSAPP_PROVIDER_ID,
                  scope: 'USER',
                }),
              ],
            },
          }),
        ),
        graphql.query('MyMessageChannels', () =>
          HttpResponse.json({ data: { myMessageChannels: [] } }),
        ),
        graphql.query('MyCalendarChannels', () =>
          HttpResponse.json({ data: { myCalendarChannels: [] } }),
        ),
        graphql.query('WorkflowStepConnectedAccountHandle', () =>
          HttpResponse.json({
            data: {
              workflowStepConnectedAccountHandle: {
                __typename: 'ConnectedAccountHandleDTO',
                id: '20202020-0000-4000-8000-00000000a099',
                handle: 'jane-doe',
                provider: ConnectedAccountProvider.APP,
                handleAliases: null,
              },
            },
          }),
        ),
        graphql.query('ApplicationConnectionProviders', () =>
          HttpResponse.json({
            data: {
              applicationConnectionProviders: [
                buildConnectionProvider({
                  id: LINKEDIN_PROVIDER_ID,
                  universalIdentifier: LINKEDIN_PROVIDER_UNIVERSAL_IDENTIFIER,
                  name: 'linkedin',
                }),
                buildConnectionProvider({
                  id: WHATSAPP_PROVIDER_ID,
                  universalIdentifier: WHATSAPP_PROVIDER_UNIVERSAL_IDENTIFIER,
                  name: 'whatsapp',
                }),
              ],
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
};

export default meta;

type Story = StoryObj<typeof WorkflowEditActionConnectionFieldInput>;

export const OwnAndSharedAccountsOfTheProvider: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Select an account'));

    expect(await body.findByText('Team LinkedIn')).toBeVisible();
    expect(body.queryByText('My WhatsApp')).not.toBeInTheDocument();

    await userEvent.click(await body.findByText('My LinkedIn'));

    await waitFor(() => {
      expect(args.onChange).toHaveBeenCalledTimes(1);
      expect(args.onChange).toHaveBeenLastCalledWith(
        '20202020-0000-4000-8000-00000000a001',
      );
    });
  },
};

export const AnotherMembersAccount: Story = {
  args: {
    connectionId: '20202020-0000-4000-8000-00000000a099',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('jane-doe')).toBeVisible();
  },
};
