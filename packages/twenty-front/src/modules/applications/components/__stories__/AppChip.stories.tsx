import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';

import { AppChip } from '@/applications/components/AppChip';
import { ComponentDecorator } from 'twenty-ui/testing';

const APPLICATION_LOGO_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' fill='%2325d366'/%3E%3C/svg%3E";

const BROKEN_LOGO_URL = 'data:image/png;base64,broken';

const meta: Meta<typeof AppChip> = {
  title: 'Modules/Applications/AppChip',
  component: AppChip,
  args: {
    size: 'md',
    chipOnly: true,
    fallbackApplicationData: {
      name: 'WhatsApp',
      logoUrl: APPLICATION_LOGO_URL,
    },
  },
  decorators: [ComponentDecorator],
};

export default meta;
type Story = StoryObj<typeof AppChip>;

export const WithBrokenLogoUrl: Story = {
  args: {
    logoUrl: BROKEN_LOGO_URL,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(async () =>
      expect(await canvas.findByRole('presentation')).toHaveAttribute(
        'src',
        APPLICATION_LOGO_URL,
      ),
    );
  },
};
