import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { waitForSelectPopup } from '@ui/primitives/input/Select/__stories__/waitForSelectPopup';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

import { SelectInput } from '../SelectInput';
import { SELECT_INPUT_OPTIONS } from './selectInputOptions';

const DESCRIPTION = 'Urgent requests are handled first.';
const ERROR = 'Low priority requests are closed for this team.';

const ValidatedPriorityExample = ({ disabled }: { disabled?: boolean }) => {
  const [priority, setPriority] = useState<string | null>(null);
  const error = priority === 'low' ? ERROR : undefined;

  return (
    <SelectInput
      label="Priority"
      placeholder="Choose a priority"
      description={DESCRIPTION}
      error={error}
      disabled={disabled}
      options={SELECT_INPUT_OPTIONS}
      value={priority}
      onValueChange={setPriority}
    />
  );
};

const meta: Meta<typeof ValidatedPriorityExample> = {
  title: 'UI/Components/Input/SelectInput/Interactions',
  component: ValidatedPriorityExample,
  tags: ['!autodocs'],
  decorators: [ComponentDecorator],
  parameters: {
    a11y: A11Y_DEFER_COLOR_CONTRAST,
    container: { width: 320, height: 240 },
  },
};

export default meta;
type Story = StoryObj<typeof ValidatedPriorityExample>;

const chooseOption = async ({
  canvasElement,
  name,
}: {
  canvasElement: HTMLElement;
  name: string;
}) => {
  const trigger = within(canvasElement).getByRole('combobox', {
    name: 'Priority',
  });

  await userEvent.click(trigger);
  const popup = await waitForSelectPopup(canvasElement);
  await userEvent.click(within(popup).getByRole('option', { name }));
  await waitFor(() => expect(popup).not.toBeVisible());
};

export const LabelAndDescription: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox', {
      name: 'Priority',
    });

    await expect(trigger).toHaveAccessibleDescription(DESCRIPTION);
    await expect(trigger).toHaveTextContent('Choose a priority');
    await expect(trigger).not.toHaveAttribute('aria-invalid', 'true');
  },
};

export const SelectsAnOption: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox', {
      name: 'Priority',
    });

    await chooseOption({ canvasElement, name: 'High' });
    await expect(trigger).toHaveTextContent('High');
  },
};

export const FormAssociation: Story = {
  render: () => (
    <>
      <form id="task" aria-label="Task">
        <SelectInput
          label="Default priority"
          name="defaultPriority"
          defaultValue="normal"
          options={SELECT_INPUT_OPTIONS}
        />
      </form>
      <SelectInput
        label="Priority"
        name="priority"
        form="task"
        options={SELECT_INPUT_OPTIONS}
      />
    </>
  ),
  play: async ({ canvasElement }) => {
    const form = within(canvasElement).getByRole<HTMLFormElement>('form', {
      name: 'Task',
    });

    await chooseOption({ canvasElement, name: 'High' });

    await expect(Object.fromEntries(new FormData(form))).toEqual({
      defaultPriority: 'normal',
      priority: 'high',
    });
  },
};

export const DisabledOption: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox', {
      name: 'Priority',
    });

    await userEvent.click(trigger);
    const popup = await waitForSelectPopup(canvasElement);

    await expect(
      within(popup).getByRole('option', { name: 'Urgent' }),
    ).toHaveAttribute('aria-disabled', 'true');
  },
};

export const ErrorReplacesDescription: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('combobox', { name: 'Priority' });

    await chooseOption({ canvasElement, name: 'Low' });
    await expect(canvas.getByText(ERROR)).toBeVisible();
    await expect(canvas.queryByText(DESCRIPTION)).not.toBeInTheDocument();
    await expect(trigger).toHaveAttribute('aria-invalid', 'true');

    await chooseOption({ canvasElement, name: 'Normal' });
    await expect(canvas.queryByText(ERROR)).not.toBeInTheDocument();
    await expect(canvas.getByText(DESCRIPTION)).toBeVisible();
    await expect(trigger).not.toHaveAttribute('aria-invalid', 'true');
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox', {
      name: 'Priority',
    });

    await expect(trigger).toBeDisabled();
  },
};
