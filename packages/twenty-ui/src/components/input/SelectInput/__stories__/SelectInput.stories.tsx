import { type Meta, type StoryObj } from '@storybook/react-vite';

import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

import { SelectInput } from '../SelectInput';
import { SELECT_INPUT_OPTIONS } from './selectInputOptions';

const meta: Meta<typeof SelectInput> = {
  id: 'ui-input-selectinput',
  title: 'UI/Components/Input/SelectInput',
  component: SelectInput,
  decorators: [ComponentDecorator],
  args: { options: SELECT_INPUT_OPTIONS },
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 320 },
  },
};

export default meta;
type Story = StoryObj<typeof SelectInput>;

export const Display: Story = {
  args: {
    label: 'Priority',
    placeholder: 'Choose a priority',
    description: 'Urgent requests are handled first.',
  },
};

export const Filled: Story = {
  args: { label: 'Priority', defaultValue: 'normal' },
};

export const WithError: Story = {
  args: {
    label: 'Priority',
    placeholder: 'Choose a priority',
    error: 'Choose a priority.',
  },
};

export const Disabled: Story = {
  args: { label: 'Priority', defaultValue: 'normal', disabled: true },
};

export const Small: Story = {
  args: { label: 'Priority', placeholder: 'Choose a priority', size: 'sm' },
};

export const WithoutLabel: Story = {
  args: { placeholder: 'Choose a priority', 'aria-label': 'Priority' },
};
