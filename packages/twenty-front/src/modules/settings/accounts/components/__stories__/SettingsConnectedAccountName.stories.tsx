import { SettingsConnectedAccountName } from '@/settings/accounts/components/SettingsConnectedAccountName';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ConnectedAccountProvider } from 'twenty-shared/types';

const APPLICATION_ID = '20202020-6a7b-4c3d-8e4f-000000000201';
const CONNECTION_PROVIDER_ID = '20202020-6a7b-4c3d-8e4f-000000000202';
const CONNECTION_PROVIDER_LOGO_URL = new URL(
  '/images/integrations/github-logo.png',
  window.location.origin,
).href;

const APP_CONNECTION = {
  name: 'Jane Doe',
  handle: 'jane-doe',
  provider: ConnectedAccountProvider.APP,
  applicationId: APPLICATION_ID,
  connectionProviderId: CONNECTION_PROVIDER_ID,
};

const meta: Meta<typeof SettingsConnectedAccountName> = {
  title: 'Modules/Settings/Accounts/SettingsConnectedAccountName',
  component: SettingsConnectedAccountName,
  args: { connectedAccount: APP_CONNECTION },
  parameters: {
    msw: {
      handlers: [
        graphql.query('ApplicationConnectionProviders', () =>
          HttpResponse.json({
            data: {
              applicationConnectionProviders: [
                {
                  __typename: 'ApplicationConnectionProvider',
                  id: CONNECTION_PROVIDER_ID,
                  applicationId: APPLICATION_ID,
                  type: 'oauth',
                  name: 'github',
                  displayName: 'GitHub',
                  scope: 'USER',
                  logoUrl: CONNECTION_PROVIDER_LOGO_URL,
                  hasConnectionCheck: false,
                  oauth: null,
                },
              ],
            },
          }),
        ),
      ],
    },
  },
};

export default meta;

type Story = StoryObj<typeof meta>;

export const AppConnection: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Jane Doe')).toBeVisible();
    expect(await canvas.findByText('jane-doe')).toBeVisible();
    await waitFor(() =>
      expect(canvasElement.querySelector('img')).toHaveAttribute(
        'src',
        CONNECTION_PROVIDER_LOGO_URL,
      ),
    );
  },
};

export const NameSameAsHandle: Story = {
  args: {
    connectedAccount: { ...APP_CONNECTION, name: 'jane-doe' },
  },
  play: async ({ canvasElement }) => {
    expect(await within(canvasElement).findAllByText('jane-doe')).toHaveLength(
      1,
    );
  },
};

export const GeneratedName: Story = {
  args: {
    connectedAccount: { ...APP_CONNECTION, name: 'GitHub #1' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('jane-doe')).toBeVisible();
    await waitFor(() =>
      expect(canvas.queryByText('GitHub #1')).not.toBeInTheDocument(),
    );
  },
};

export const BuiltInAccount: Story = {
  args: {
    connectedAccount: {
      name: 'Jane Doe',
      handle: 'jane.doe@gmail.com',
      provider: ConnectedAccountProvider.GOOGLE,
    },
  },
  play: async ({ canvasElement }) => {
    expect(
      await within(canvasElement).findByText('jane.doe@gmail.com'),
    ).toBeVisible();
  },
};

export const LongNameWithTooltip: Story = {
  args: {
    connectedAccount: {
      ...APP_CONNECTION,
      name: 'Jane Alexandra Doe-Montgomery of the Very Long Name',
      handle: 'jane-alexandra-doe-montgomery-with-a-long-handle',
    },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 200 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.hover(
      await canvas.findByText(
        'Jane Alexandra Doe-Montgomery of the Very Long Name',
      ),
    );

    expect(
      await within(document.body).findByText(
        'Jane Alexandra Doe-Montgomery of the Very Long Name jane-alexandra-doe-montgomery-with-a-long-handle',
      ),
    ).toBeVisible();
  },
};
