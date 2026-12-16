import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

import { TextArea } from '../TextArea';

const DESCRIPTION = 'Describe your service in at least 10 characters.';
const ERROR = 'Enter at least 10 characters.';

const DescriptionExample = () => {
  const [value, setValue] = useState('');

  return (
    <TextArea
      label="Description"
      description={DESCRIPTION}
      error={value.length > 0 && value.length < 10 ? ERROR : undefined}
      value={value}
      onValueChange={setValue}
      rows={6}
      autoResize
    />
  );
};

const meta: Meta<typeof DescriptionExample> = {
  title: 'UI/Components/Input/TextArea/Interactions',
  component: DescriptionExample,
  tags: ['!autodocs'],
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 400 },
  },
};

export default meta;
type Story = StoryObj<typeof DescriptionExample>;

export const LabelAndKeyboard: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Description' });

    await userEvent.click(canvas.getByText('Description'));
    await expect(field).toHaveFocus();
    await expect(field).toHaveAccessibleDescription(DESCRIPTION);
    await userEvent.keyboard('Import contacts{Enter}Review duplicates');
    await expect(field).toHaveValue('Import contacts\nReview duplicates');
    await userEvent.tab();
    await expect(field).not.toHaveFocus();
  },
};

export const ErrorReplacesDescription: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Description' });

    await userEvent.type(field, 'Import');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByText(ERROR)).toBeVisible();
    await expect(field).toHaveAccessibleDescription(ERROR);
    await expect(canvas.queryByText(DESCRIPTION)).not.toBeInTheDocument();

    await userEvent.type(field, ' contacts');
    await expect(field).not.toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.queryByText(ERROR)).not.toBeInTheDocument();
    await expect(field).toHaveAccessibleDescription(DESCRIPTION);
  },
};

export const AutoResize: Story = {
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('textbox', {
      name: 'Description',
    });
    const initialHeight = field.clientHeight;

    await userEvent.click(field);
    await userEvent.paste('One\nTwo\nThree\nFour\nFive\nSix\nSeven');
    await waitFor(() =>
      expect(field.clientHeight).toBeGreaterThan(initialHeight),
    );

    await userEvent.clear(field);
    await waitFor(() => expect(field.clientHeight).toBe(initialHeight));
  },
};

export const FormSubmission: Story = {
  render: () => (
    <form aria-label="Service">
      <TextArea label="Description" name="description" />
      <TextArea label="Notes" name="notes" defaultValue="Private" disabled />
    </form>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('textbox', { name: 'Description' });

    await userEvent.type(field, 'Import contacts{Enter}Review duplicates');

    const form = canvas.getByRole<HTMLFormElement>('form', { name: 'Service' });
    await expect(Object.fromEntries(new FormData(form))).toEqual({
      description: 'Import contacts\nReview duplicates',
    });
  },
};
