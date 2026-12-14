import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';
import { Text } from 'twenty-ui/primitives/typography';

import { SettingsAdvancedSections } from '@/settings/advanced-sections/components/SettingsAdvancedSections';

const meta: Meta<typeof SettingsAdvancedSections> = {
  title: 'Modules/Settings/SettingsAdvancedSections',
  component: SettingsAdvancedSections,
  decorators: [ComponentDecorator],
  args: {
    sectionLabels: ['API names', 'Translations', 'Search', 'Indexes'],
    children: (
      <>
        <Text>API names section</Text>
        <Text>Search section</Text>
      </>
    ),
  },
};

export default meta;
type Story = StoryObj<typeof SettingsAdvancedSections>;

export const Closed: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: /Show advanced settings/ }),
    ).toHaveTextContent('API names, Translations, Search +1');
    await expect(canvas.getByText('API names section')).not.toBeVisible();
  },
};

export const OpenAndClose: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: /Show advanced settings/ }),
    );

    await waitFor(() =>
      expect(canvas.getByText('Search section')).toBeVisible(),
    );

    await userEvent.click(
      canvas.getByRole('button', { name: 'Hide advanced settings' }),
    );

    await waitFor(() =>
      expect(canvas.getByText('Search section')).not.toBeVisible(),
    );
  },
};

export const OpenWhileInvalid: Story = {
  args: { hasError: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'Hide advanced settings' }),
    ).toBeVisible();
    await expect(canvas.getByText('API names section')).toBeVisible();
  },
};
