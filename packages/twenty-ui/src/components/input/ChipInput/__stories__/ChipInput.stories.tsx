import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Autocomplete } from '@ui/primitives/input/Autocomplete/Autocomplete';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

import { ChipInput } from '../ChipInput';
import { ChipInputExample } from './ChipInputExample';

const SUGGESTIONS = ['Tim Apple', 'Craig Federighi', 'Eddy Cue'];

const meta: Meta<typeof ChipInputExample> = {
  id: 'ui-input-chipinput',
  title: 'UI/Components/Input/ChipInput',
  component: ChipInputExample,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 520 },
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: { onRemoveChips: fn() },
};

export default meta;

type Story = StoryObj<typeof ChipInputExample>;

export const Display: Story = {};

export const Empty: Story = { args: { initialChips: [] } };

export const Invalid: Story = {
  args: {
    initialChips: [
      { key: 'jane', label: 'Jane Austen' },
      { key: 'typo', label: 'not-an-email', isInvalid: true },
    ],
  },
};

export const Disabled: Story = { args: { disabled: true } };

export const ReadOnly: Story = { args: { isReadOnly: true } };

export const BackspaceSelectsThenRemoves: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Add people' });

    await userEvent.click(input);
    await userEvent.keyboard('{Backspace}');

    await expect(canvas.getByText('Jony Ive')).toBeVisible();
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Jony Ive selected. Press Backspace to remove.',
    );
    await expect(args.onRemoveChips).not.toHaveBeenCalled();

    await userEvent.keyboard('{Backspace}');

    await expect(canvas.queryByText('Jony Ive')).not.toBeInTheDocument();
    await expect(args.onRemoveChips).toHaveBeenCalledTimes(1);
    await expect(args.onRemoveChips).toHaveBeenCalledWith(['jony']);
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Jony Ive removed. Phil Schiler selected. Press Backspace to remove.',
    );
    await expect(input).toHaveFocus();
  },
};

export const RangeSelection: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('textbox', { name: 'Add people' }));
    await userEvent.keyboard('{ArrowLeft}{Shift>}{ArrowLeft}{/Shift}');

    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Phil Schiler, Jony Ive selected. Press Backspace to remove.',
    );

    await userEvent.keyboard('{Delete}');

    await expect(args.onRemoveChips).toHaveBeenCalledTimes(1);
    await expect(args.onRemoveChips).toHaveBeenCalledWith(['phil', 'jony']);
    await expect(canvas.getByText('Jane Austen')).toBeVisible();
  },
};

export const ClickSelectsAndRemoveButtonRemoves: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Add people' });

    await userEvent.click(canvas.getByText('Jane Austen'));

    await expect(input).toHaveFocus();
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Jane Austen selected. Press Backspace to remove.',
    );

    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove Phil Schiler' }),
    );

    await expect(args.onRemoveChips).toHaveBeenCalledTimes(1);
    await expect(args.onRemoveChips).toHaveBeenCalledWith(['phil']);
    await expect(canvas.queryByText('Phil Schiler')).not.toBeInTheDocument();
    await expect(input).toHaveFocus();
  },
};

export const WithSuggestions: Story = {
  render: () => (
    <Autocomplete.Root items={SUGGESTIONS} openOnInputClick>
      <Autocomplete.InputGroup
        render={
          <ChipInput.Root
            aria-label="Recipients"
            chipKeys={['jane']}
            onRemoveChips={fn()}
            getSelectionAnnouncement={() => 'Jane Austen selected.'}
          />
        }
      >
        <ChipInput.Chip chipKey="jane" removeLabel="Remove Jane Austen">
          Jane Austen
        </ChipInput.Chip>
        <Autocomplete.Input
          aria-label="Add people"
          placeholder="Add people"
          render={<ChipInput.Input />}
        />
      </Autocomplete.InputGroup>
      <Autocomplete.Portal>
        <Autocomplete.Positioner>
          <Autocomplete.Popup>
            <Autocomplete.List aria-label="People">
              {(person: string) => (
                <Autocomplete.Item key={person} value={person}>
                  {person}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  ),
};

export const SuggestionsYieldToChips: Story = {
  ...WithSuggestions,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const input = canvas.getByRole('combobox', { name: 'Add people' });

    await userEvent.click(canvas.getByText('Jane Austen'));

    await expect(body.queryByRole('listbox')).not.toBeInTheDocument();
    await expect(canvas.getByRole('status')).toHaveTextContent(
      'Jane Austen selected.',
    );

    await userEvent.click(input);
    await waitFor(() => expect(body.getByRole('listbox')).toBeVisible());

    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(body.queryByRole('listbox')).not.toBeInTheDocument(),
    );
    await expect(canvas.getByText('Jane Austen')).toBeVisible();
  },
};
