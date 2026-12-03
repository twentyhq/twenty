import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { SettingsApplicationConnectionNameCell } from '@/settings/applications/components/SettingsApplicationConnectionNameCell';
import { ComponentDecorator } from 'twenty-ui/testing';

const PROVIDER_LOGO_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%2325d366'/%3E%3C/svg%3E";

const meta: Meta<typeof SettingsApplicationConnectionNameCell> = {
  title: 'Modules/Settings/Applications/SettingsApplicationConnectionNameCell',
  component: SettingsApplicationConnectionNameCell,
  args: {
    connection: { name: 'Ada Lovelace', handle: '+33612345678' },
    connectionProvider: { displayName: 'WhatsApp', logoUrl: PROVIDER_LOGO_URL },
  },
  decorators: [ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof SettingsApplicationConnectionNameCell>;

export const WithLogo: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const logo = await canvas.findByRole('img', { name: 'WhatsApp' });
    const name = await canvas.findByText('Ada Lovelace');

    expect(
      logo.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(await canvas.findByText('+33612345678')).toBeVisible();
  },
};

export const WithoutLogo: Story = {
  args: {
    connectionProvider: { displayName: 'WhatsApp', logoUrl: null },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Ada Lovelace')).toBeVisible();
    expect(canvas.queryByRole('img')).not.toBeInTheDocument();
  },
};

export const WithNameSameAsHandle: Story = {
  args: {
    connection: { name: '+33612345678', handle: '+33612345678' },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findAllByText('+33612345678')).toHaveLength(1);
  },
};

export const WithLongContent: Story = {
  args: {
    connection: {
      name: 'Augusta Ada King, Countess of Lovelace',
      handle: 'ada.lovelace@analytical-engine.example.com',
    },
  },
  parameters: {
    container: { width: 240 },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.hover(
      await canvas.findByText('Augusta Ada King, Countess of Lovelace'),
    );

    expect(
      await within(canvasElement.ownerDocument.body).findByText(
        'Augusta Ada King, Countess of Lovelace ada.lovelace@analytical-engine.example.com',
      ),
    ).toBeVisible();
  },
};
