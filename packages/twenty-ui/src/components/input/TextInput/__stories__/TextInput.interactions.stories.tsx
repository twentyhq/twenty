import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

import { TextInput } from '../TextInput';

const DESCRIPTION = 'We send account updates to this address.';
const ERROR = 'Enter a valid email address.';

const ValidatedEmailExample = ({ disabled }: { disabled?: boolean }) => {
  const [email, setEmail] = useState('');
  const error = email === '' || email.includes('@') ? undefined : ERROR;

  return (
    <TextInput
      label="Work email"
      description={DESCRIPTION}
      error={error}
      disabled={disabled}
      value={email}
      onValueChange={setEmail}
    />
  );
};

const meta: Meta<typeof ValidatedEmailExample> = {
  title: 'UI/Components/Input/TextInput/Interactions',
  component: ValidatedEmailExample,
  tags: ['!autodocs'],
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 320 },
  },
};

export default meta;
type Story = StoryObj<typeof ValidatedEmailExample>;

export const LabelAndDescription: Story = {
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', {
      name: 'Work email',
    });

    await expect(input).toHaveAccessibleDescription(DESCRIPTION);
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  },
};

export const ErrorReplacesDescription: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Work email' });

    await userEvent.type(input, 'jocelyn');
    await expect(canvas.getByText(ERROR)).toBeVisible();
    await expect(canvas.queryByText(DESCRIPTION)).not.toBeInTheDocument();
    await expect(input).toHaveAttribute('aria-invalid', 'true');

    await userEvent.type(input, '@twenty.com');
    await expect(canvas.queryByText(ERROR)).not.toBeInTheDocument();
    await expect(canvas.getByText(DESCRIPTION)).toBeVisible();
    await expect(input).not.toHaveAttribute('aria-invalid', 'true');
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', {
      name: 'Work email',
    });

    await expect(input).toBeDisabled();
    await userEvent.type(input, 'jocelyn');
    await expect(input).toHaveValue('');
  },
};
