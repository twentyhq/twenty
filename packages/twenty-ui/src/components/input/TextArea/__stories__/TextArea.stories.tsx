import { type Meta, type StoryObj } from '@storybook/react-vite';

import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

import { TextArea } from '../TextArea';

const meta: Meta<typeof TextArea> = {
  id: 'ui-input-text-area',
  title: 'UI/Components/Input/TextArea',
  component: TextArea,
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 400 },
  },
};

export default meta;
type Story = StoryObj<typeof TextArea>;

export const Display: Story = {
  args: {
    label: 'Description',
    description: 'Include the scope and duration of the service.',
    placeholder: 'What will the client receive?',
    rows: 6,
    autoResize: true,
  },
};

export const WelcomeMessage: Story = {
  args: {
    label: 'Message',
    defaultValue:
      'Welcome to the partner program!\n\nStart by completing your profile.',
    rows: 14,
    autoResize: true,
  },
};

export const WithError: Story = {
  args: {
    label: 'Description',
    error: 'Enter a description.',
    rows: 3,
  },
};

export const Disabled: Story = {
  args: {
    label: 'Description',
    defaultValue: 'Import contacts from an existing CRM.',
    disabled: true,
  },
};
