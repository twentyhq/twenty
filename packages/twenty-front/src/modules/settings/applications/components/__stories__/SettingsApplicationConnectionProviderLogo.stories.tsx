import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { SettingsApplicationConnectionProviderLogo } from '@/settings/applications/components/SettingsApplicationConnectionProviderLogo';
import { ComponentDecorator } from 'twenty-ui/testing';

const PROVIDER_LOGO_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%2325d366'/%3E%3C/svg%3E";

const meta: Meta<typeof SettingsApplicationConnectionProviderLogo> = {
  title:
    'Modules/Settings/Applications/SettingsApplicationConnectionProviderLogo',
  component: SettingsApplicationConnectionProviderLogo,
  decorators: [ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof SettingsApplicationConnectionProviderLogo>;

export const WithLogo: Story = {
  args: {
    connectionProvider: { displayName: 'WhatsApp', logoUrl: PROVIDER_LOGO_URL },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByRole('img', { name: 'WhatsApp' })).toBeVisible();
  },
};

export const WithoutLogo: Story = {
  args: {
    connectionProvider: { displayName: 'WhatsApp', logoUrl: null },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.queryByRole('img')).not.toBeInTheDocument();
  },
};
