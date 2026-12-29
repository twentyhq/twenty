import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { IconFieldDisplay } from '@/object-record/record-field/ui/meta-types/display/components/IconFieldDisplay';
import { getIconFieldDecorator } from '~/testing/decorators/getIconFieldDecorator';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';

const IMAGE_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const meta: Meta<typeof IconFieldDisplay> = {
  title: 'UI/Data/Field/Display/IconFieldDisplay',
  component: IconFieldDisplay,
};

export default meta;
type Story = StoryObj<typeof IconFieldDisplay>;

export const IconOnBackground: Story = {
  decorators: [
    getIconFieldDecorator({
      iconName: 'IconRocket',
      iconColor: 'blue',
      backgroundColor: 'sky',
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

export const BareIcon: Story = {
  decorators: [
    getIconFieldDecorator({ iconName: 'IconRocket', iconColor: 'red' }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
};

export const EmojiOnBackground: Story = {
  decorators: [
    getIconFieldDecorator({ emoji: '🌱', backgroundColor: 'green' }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  play: async ({ canvasElement }) => {
    expect(await within(canvasElement).findByText('🌱')).toBeVisible();
  },
};

export const BareEmoji: Story = {
  decorators: [
    getIconFieldDecorator({ emoji: '🌱' }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
};

export const Image: Story = {
  decorators: [
    getIconFieldDecorator({
      backgroundColor: 'green',
      files: [{ fileId: 'file-id', label: 'logo.png', url: IMAGE_URL }],
    }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelector('img')).toHaveAttribute(
        'src',
        IMAGE_URL,
      );
    });
  },
};

export const UnknownIconName: Story = {
  decorators: [
    getIconFieldDecorator({ iconName: 'IconThatDoesNotExist' }),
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
    getIconFieldDecorator({ iconColor: 'blue', backgroundColor: 'sky' }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  play: async ({ canvasElement }) => {
    expect(canvasElement.querySelector('svg')).not.toBeInTheDocument();
    expect(canvasElement.querySelector('img')).not.toBeInTheDocument();
  },
};
