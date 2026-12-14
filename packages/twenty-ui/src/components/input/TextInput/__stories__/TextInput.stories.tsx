import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

import { TextInput } from '../TextInput';
import { type TextInputProps } from '../types/TextInputProps';

const TextInputExample = (props: TextInputProps) => {
  const [value, setValue] = useState(String(props.defaultValue ?? ''));

  return (
    <TextInput
      {...props}
      defaultValue={undefined}
      value={value}
      onValueChange={setValue}
    />
  );
};

const meta: Meta<typeof TextInputExample> = {
  id: 'ui-input-textinput',
  title: 'UI/Components/Input/TextInput',
  component: TextInputExample,
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 320 },
  },
};

export default meta;
type Story = StoryObj<typeof TextInputExample>;

export const Display: Story = {
  args: {
    label: 'Work email',
    placeholder: 'you@example.com',
    description: 'We send account updates to this address.',
  },
};

export const Filled: Story = {
  args: { label: 'Company name', defaultValue: 'Twenty' },
};

export const WithError: Story = {
  args: {
    label: 'Work email',
    defaultValue: 'jocelyn@',
    error: 'Enter a valid email address.',
  },
};

export const Disabled: Story = {
  args: { label: 'Workspace URL', defaultValue: 'twenty.com', disabled: true },
};

export const Small: Story = {
  args: { label: 'Title', placeholder: 'Untitled', size: 'sm' },
};

export const WithoutLabel: Story = {
  args: { placeholder: 'Type something', 'aria-label': 'Free text' },
};
