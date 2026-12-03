import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ConnectedAccountProvider } from 'twenty-shared/types';

import { SettingsConnectedAccountName } from '@/settings/accounts/components/SettingsConnectedAccountName';
import { ComponentDecorator } from 'twenty-ui/testing';

const CONNECTION_PROVIDER_LOGO_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%2325d366'/%3E%3C/svg%3E";

const meta: Meta<typeof SettingsConnectedAccountName> = {
  title: 'Modules/Settings/Accounts/SettingsConnectedAccountName',
  component: SettingsConnectedAccountName,
  args: {
    connectedAccount: {
      name: 'Ada Lovelace',
      handle: '+33612345678',
      provider: ConnectedAccountProvider.APP,
      applicationId: '20202020-6a7b-4c3d-8e4f-000000000101',
    },
    connectionProviderLogoUrl: CONNECTION_PROVIDER_LOGO_URL,
  },
  decorators: [ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof SettingsConnectedAccountName>;

export const AppConnection: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const logo = await canvas.findByRole('presentation');
    const name = await canvas.findByText('Ada Lovelace');

    expect(logo).toHaveAttribute('src', CONNECTION_PROVIDER_LOGO_URL);
    expect(
      logo.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(await canvas.findByText('+33612345678')).toBeVisible();
  },
};

export const WithNameSameAsHandle: Story = {
  args: {
    connectedAccount: {
      name: '+33612345678',
      handle: '+33612345678',
      provider: ConnectedAccountProvider.APP,
      applicationId: '20202020-6a7b-4c3d-8e4f-000000000101',
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findAllByText('+33612345678')).toHaveLength(1);
  },
};

export const WithLongContent: Story = {
  args: {
    connectedAccount: {
      name: 'Augusta Ada King, Countess of Lovelace',
      handle: 'ada.lovelace@analytical-engine.example.com',
      provider: ConnectedAccountProvider.APP,
      applicationId: '20202020-6a7b-4c3d-8e4f-000000000101',
    },
  },
  parameters: {
    container: { width: 240 },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const logo = await canvas.findByRole('presentation');
    const name = await canvas.findByText(
      'Augusta Ada King, Countess of Lovelace',
    );

    expect(logo.getBoundingClientRect().right).toBeLessThanOrEqual(
      name.getBoundingClientRect().left,
    );

    await userEvent.hover(name);

    expect(
      await within(canvasElement.ownerDocument.body).findByText(
        'Augusta Ada King, Countess of Lovelace ada.lovelace@analytical-engine.example.com',
      ),
    ).toBeVisible();
  },
};

export const BuiltInAccount: Story = {
  args: {
    connectedAccount: {
      name: null,
      handle: 'ada@example.com',
      provider: ConnectedAccountProvider.GOOGLE,
      applicationId: null,
    },
    connectionProviderLogoUrl: undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('ada@example.com')).toBeVisible();
    expect(canvas.queryByRole('presentation')).not.toBeInTheDocument();
  },
};
