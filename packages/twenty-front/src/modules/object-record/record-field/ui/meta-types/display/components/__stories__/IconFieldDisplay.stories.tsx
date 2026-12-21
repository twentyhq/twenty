import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { IconFieldDisplay } from '@/object-record/record-field/ui/meta-types/display/components/IconFieldDisplay';
import { getIconFieldDecorator } from '~/testing/decorators/getIconFieldDecorator';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';

const meta: Meta<typeof IconFieldDisplay> = {
  title: 'UI/Data/Field/Display/IconFieldDisplay',
  component: IconFieldDisplay,
};

export default meta;
type Story = StoryObj<typeof IconFieldDisplay>;

export const Default: Story = {
  decorators: [
    getIconFieldDecorator({
      name: 'IconRocket',
      color: 'blue',
      backgroundColor: null,
    }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelector('svg')).toBeInTheDocument();
    });
  },
};

export const WithoutColor: Story = {
  decorators: [
    getIconFieldDecorator({
      name: 'IconRocket',
      color: null,
      backgroundColor: null,
    }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
};

export const UnknownIconName: Story = {
  decorators: [
    getIconFieldDecorator({
      name: 'IconThatDoesNotExist',
      color: 'red',
      backgroundColor: null,
    }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelector('svg')).toBeInTheDocument();
    });
  },
};

export const Empty: Story = {
  decorators: [
    getIconFieldDecorator({ name: null, color: 'blue', backgroundColor: null }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  play: async ({ canvasElement }) => {
    expect(canvasElement.querySelector('svg')).not.toBeInTheDocument();
  },
};
