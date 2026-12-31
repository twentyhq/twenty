import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { ComponentDecorator } from 'twenty-ui/testing';

import { FieldDisplay } from '@/object-record/record-field/ui/components/FieldDisplay';
import { AvatarFieldDisplay } from '@/object-record/record-field/ui/meta-types/display/components/AvatarFieldDisplay';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { getAvatarFieldDecorator } from '~/testing/decorators/getAvatarFieldDecorator';
import { IconsProviderDecorator } from '~/testing/decorators/IconsProviderDecorator';

const IMAGE_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const meta: Meta<typeof AvatarFieldDisplay> = {
  title: 'UI/Data/Field/Display/AvatarFieldDisplay',
  component: AvatarFieldDisplay,
};

export default meta;
type Story = StoryObj<typeof AvatarFieldDisplay>;

export const IconOnBackground: Story = {
  decorators: [
    getAvatarFieldDecorator({
      fieldValue: {
        iconName: 'IconRocket',
        iconColor: 'blue',
        backgroundColor: 'sky',
      },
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
    getAvatarFieldDecorator({
      fieldValue: { iconName: 'IconRocket', iconColor: 'red' },
    }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
};

export const EmojiOnBackground: Story = {
  decorators: [
    getAvatarFieldDecorator({
      fieldValue: { emoji: '🌱', backgroundColor: 'green' },
    }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  play: async ({ canvasElement }) => {
    expect(await within(canvasElement).findByText('🌱')).toBeVisible();
  },
};

export const BareEmoji: Story = {
  decorators: [
    getAvatarFieldDecorator({ fieldValue: { emoji: '🌱' } }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
};

export const Image: Story = {
  decorators: [
    getAvatarFieldDecorator({
      fieldValue: {
        backgroundColor: 'green',
        files: [{ fileId: 'file-id', label: 'logo.png', url: IMAGE_URL }],
      },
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

export const IconFieldType: Story = {
  render: () => <FieldDisplay />,
  decorators: [
    getAvatarFieldDecorator({
      fieldValue: { emoji: '🌱', backgroundColor: 'green' },
      fieldType: FieldMetadataType.ICON,
    }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  play: async ({ canvasElement }) => {
    expect(await within(canvasElement).findByText('🌱')).toBeVisible();
  },
};

export const UnknownIconName: Story = {
  decorators: [
    getAvatarFieldDecorator({
      fieldValue: { iconName: 'IconThatDoesNotExist' },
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
    getAvatarFieldDecorator({
      fieldValue: { iconColor: 'blue', backgroundColor: 'sky' },
    }),
    IconsProviderDecorator,
    ComponentDecorator,
  ],
  play: async ({ canvasElement }) => {
    expect(canvasElement.querySelector('svg')).not.toBeInTheDocument();
    expect(canvasElement.querySelector('img')).not.toBeInTheDocument();
  },
};
