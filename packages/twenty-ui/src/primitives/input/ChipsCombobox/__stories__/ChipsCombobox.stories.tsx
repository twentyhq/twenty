import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Autocomplete } from '@ui/primitives/input/Autocomplete/Autocomplete';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

import { ChipsCombobox } from '../ChipsCombobox';
import { ChipsComboboxExample } from './ChipsComboboxExample';

const SUGGESTIONS = ['Tim Apple', 'Craig Federighi', 'Eddy Cue'];

const meta: Meta<typeof ChipsComboboxExample> = {
  id: 'ui-input-chipscombobox',
  title: 'UI/Input/ChipsCombobox',
  component: ChipsComboboxExample,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 520 },
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: { onRemoveChips: fn() },
};

export default meta;

type Story = StoryObj<typeof ChipsComboboxExample>;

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

export const WithSuggestions: Story = {
  render: () => (
    <Autocomplete.Root items={SUGGESTIONS} openOnInputClick>
      <Autocomplete.InputGroup
        render={
          <ChipsCombobox.Root
            aria-label="Recipients"
            chipKeys={['jane']}
            onRemoveChips={fn()}
            getSelectionAnnouncement={() => 'Jane Austen selected.'}
          />
        }
      >
        <ChipsCombobox.Chip chipKey="jane" removeLabel="Remove Jane Austen">
          Jane Austen
        </ChipsCombobox.Chip>
        <Autocomplete.Input
          aria-label="Add people"
          placeholder="Add people"
          render={<ChipsCombobox.Input />}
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
