import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { ComponentDecorator } from '@ui/testing';

import { TextInput } from '../TextInput';
import { type TextInputProps } from '../types/TextInputProps';

const Render = (args: TextInputProps) => {
  const [value, setValue] = useState(args.value);
  const handleChange = (text: string) => {
    args.onChange?.(text);
    setValue(text);
  };

  return <TextInput {...args} value={value} onChange={handleChange} />;
};

const meta: Meta<typeof TextInput> = {
  id: 'ui-input-textinput',
  title: 'UI/Components/Input/TextInput',
  component: TextInput,
  decorators: [ComponentDecorator],
  args: { placeholder: 'Tim' },
  render: Render,
};

export default meta;
type Story = StoryObj<typeof TextInput>;

export const Display: Story = {
  args: {
    label: 'Workspace name',
    hint: 'Shown to everyone you invite.',
    placeholder: 'Acme',
    fullWidth: true,
  },
  parameters: { container: { width: 320 } },
};

export const Default: Story = {};

export const Filled: Story = {
  args: { value: 'Tim' },
};

export const Disabled: Story = {
  args: { disabled: true, value: 'Tim' },
};

export const AutoGrow: Story = {
  args: { autoGrow: true, value: 'Tim' },
};

export const AutoGrowWithPlaceholder: Story = {
  args: { autoGrow: true, placeholder: 'Tim' },
};

export const Small: Story = {
  args: { sizeVariant: 'sm', value: 'Tim' },
};

export const AutoGrowSmall: Story = {
  args: { autoGrow: true, sizeVariant: 'sm', value: 'Tim' },
};

export const WithLeftAdornment: Story = {
  args: {
    leftAdornment: 'https://',
  },
};

export const WithRightAdornment: Story = {
  args: {
    rightAdornment: '@twenty.com',
  },
};

export const WithError: Story = {
  args: {
    value: 'moblank',
    label: 'Subdomain',
    hint: 'Choose your workspace address',
    rightAdornment: '.twenty.com',
    error: 'Subdomain already taken',
    fullWidth: true,
  },
};
