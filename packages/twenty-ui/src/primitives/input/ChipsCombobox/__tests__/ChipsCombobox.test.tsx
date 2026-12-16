import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';

import { DirectionProvider } from '@ui/primitives/layout/DirectionProvider/DirectionProvider';

import { ChipsCombobox } from '../ChipsCombobox';

const CHIPS = [
  { key: 'a', label: 'Ada' },
  { key: 'b', label: 'Bob' },
  { key: 'c', label: 'Cat' },
];

const getLabels = (chipKeys: string[]) =>
  CHIPS.filter(({ key }) => chipKeys.includes(key))
    .map(({ label }) => label)
    .join(', ');

const setup = ({
  disabled = false,
  readOnly = false,
  direction = 'ltr',
}: {
  disabled?: boolean;
  readOnly?: boolean;
  direction?: 'ltr' | 'rtl';
} = {}) => {
  const onRemoveChips = vi.fn();

  render(
    <DirectionProvider direction={direction}>
      <ChipsCombobox.Root
        aria-label="Recipients"
        chipKeys={CHIPS.map(({ key }) => key)}
        disabled={disabled}
        readOnly={readOnly}
        onRemoveChips={onRemoveChips}
        getSelectionAnnouncement={(chipKeys) =>
          `${getLabels(chipKeys)} selected`
        }
        getRemovalAnnouncement={(chipKeys) => `${getLabels(chipKeys)} removed`}
      >
        {CHIPS.map(({ key, label }) => (
          <ChipsCombobox.Chip
            key={key}
            chipKey={key}
            removeLabel={`Remove ${label}`}
          >
            {label}
          </ChipsCombobox.Chip>
        ))}
        <ChipsCombobox.Input aria-label="Add people" />
      </ChipsCombobox.Root>
    </DirectionProvider>,
  );

  return {
    user: userEvent.setup(),
    onRemoveChips,
    input: screen.getByRole('textbox', { name: 'Add people' }),
    status: screen.getByRole('status'),
  };
};

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

runComponentConformance({
  name: 'ChipsCombobox.Root',
  element: (
    <ChipsCombobox.Root chipKeys={[]} onRemoveChips={() => undefined}>
      <ChipsCombobox.Input aria-label="Add people" />
    </ChipsCombobox.Root>
  ),
  refInstanceOf: HTMLDivElement,
  renderPropTagName: 'div',
});

describe('ChipsCombobox', () => {
  it('selects the last chip on the first Backspace and removes it on the second', async () => {
    const { user, onRemoveChips, input, status } = setup();

    await user.click(input);
    await user.keyboard('{Backspace}');

    expect(status).toHaveTextContent('Cat selected');
    expect(onRemoveChips).not.toHaveBeenCalled();

    await user.keyboard('{Backspace}');

    expect(onRemoveChips).toHaveBeenCalledExactlyOnceWith(['c']);
    expect(status).toHaveTextContent('Cat removed Bob selected');
  });

  it('never lets a held Backspace reach the chips', async () => {
    const { user, onRemoveChips, input, status } = setup();

    await user.click(input);
    fireEvent.keyDown(input, { key: 'Backspace', repeat: true });

    expect(status).toBeEmptyDOMElement();

    await user.keyboard('{Backspace}');
    fireEvent.keyDown(input, { key: 'Backspace', repeat: true });

    expect(status).toHaveTextContent('Cat selected');
    expect(onRemoveChips).not.toHaveBeenCalled();
  });

  it('leaves Backspace to the text while something is typed', async () => {
    const { user, onRemoveChips, input, status } = setup();

    await user.type(input, 'xy{Backspace}');

    expect(input).toHaveValue('x');
    expect(status).toBeEmptyDOMElement();
    expect(onRemoveChips).not.toHaveBeenCalled();
  });

  it('extends the selection with Shift and removes the range with Delete', async () => {
    const { user, onRemoveChips, input, status } = setup();

    await user.click(input);
    await user.keyboard('{ArrowLeft}{Shift>}{ArrowLeft}{/Shift}');

    expect(status).toHaveTextContent('Bob, Cat selected');

    await user.keyboard('{Delete}');

    expect(onRemoveChips).toHaveBeenCalledExactlyOnceWith(['b', 'c']);
  });

  it('gives the caret back when moving right past the last chip', async () => {
    const { user, input, status } = setup();

    await user.click(input);
    await user.keyboard('{ArrowLeft}{ArrowRight}');

    expect(status).toBeEmptyDOMElement();
  });

  it('mirrors the arrow keys in a right-to-left layout', async () => {
    const { user, input, status } = setup({ direction: 'rtl' });

    await user.click(input);
    await user.keyboard('{ArrowLeft}');

    expect(status).toBeEmptyDOMElement();

    await user.keyboard('{ArrowRight}{ArrowRight}');

    expect(status).toHaveTextContent('Bob selected');

    await user.keyboard('{ArrowLeft}{ArrowLeft}');

    expect(status).toBeEmptyDOMElement();
  });

  it('clears the selection on Escape, on typing and on blur', async () => {
    const { user, input, status } = setup();

    await user.click(input);
    await user.keyboard('{Backspace}{Escape}');
    expect(status).toBeEmptyDOMElement();

    await user.keyboard('{Backspace}z');
    expect(status).toBeEmptyDOMElement();

    await user.clear(input);
    await user.keyboard('{Backspace}');
    await user.tab();
    expect(status).toBeEmptyDOMElement();
  });

  it('selects on click, toggles with a modifier and extends with Shift', async () => {
    const { user, input, status } = setup();

    await user.click(screen.getByText('Ada'));

    expect(input).toHaveFocus();
    expect(status).toHaveTextContent('Ada selected');

    await user.keyboard('{Meta>}');
    await user.click(screen.getByText('Cat'));
    await user.keyboard('{/Meta}');

    expect(status).toHaveTextContent('Ada, Cat selected');

    await user.keyboard('{Shift>}');
    await user.click(screen.getByText('Bob'));
    await user.keyboard('{/Shift}');

    expect(status).toHaveTextContent('Bob, Cat selected');
  });

  it('clears the selection when the input is clicked, so Backspace edits the text again', async () => {
    const { user, onRemoveChips, input, status } = setup();

    await user.click(input);
    await user.keyboard('xy');
    await user.click(screen.getByText('Ada'));

    expect(status).toHaveTextContent('Ada selected');

    await user.click(input);

    expect(status).toBeEmptyDOMElement();

    await user.keyboard('{Backspace}');

    expect(input).toHaveValue('x');
    expect(onRemoveChips).not.toHaveBeenCalled();
  });

  it('walks the chips with ArrowLeft once one is selected, even with the caret after typed text', async () => {
    const { user, input, status } = setup();

    await user.click(input);
    await user.keyboard('xy');
    await user.click(screen.getByText('Cat'));
    await user.keyboard('{ArrowLeft}');

    expect(status).toHaveTextContent('Bob selected');

    await user.keyboard('{Shift>}{ArrowLeft}{/Shift}');

    expect(status).toHaveTextContent('Ada, Bob selected');
    expect(input).toHaveValue('xy');
  });

  it('removes one chip from its button and returns focus to the input', async () => {
    const { user, onRemoveChips, input, status } = setup();

    await user.click(screen.getByRole('button', { name: 'Remove Bob' }));

    expect(onRemoveChips).toHaveBeenCalledExactlyOnceWith(['b']);
    expect(status).toHaveTextContent('Bob removed');
    expect(input).toHaveFocus();
  });

  it('leaves Escape to an expanded popup', async () => {
    const { user, input, status } = setup();

    await user.click(input);
    await user.keyboard('{Backspace}');
    input.setAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');

    expect(status).toHaveTextContent('Cat selected');
  });

  it('leaves keys to an input method while it composes', () => {
    const { input, status } = setup();

    input.focus();
    fireEvent.keyDown(input, { key: 'Backspace', isComposing: true });
    fireEvent.keyDown(input, { key: 'Backspace', keyCode: 229 });

    expect(status).toBeEmptyDOMElement();
  });

  it('ignores chip keys and clicks while disabled', async () => {
    const { user, onRemoveChips, input, status } = setup({ disabled: true });

    await user.click(screen.getByText('Ada'));
    fireEvent.keyDown(input, { key: 'Backspace' });

    expect(input).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove Ada' })).toBeDisabled();
    expect(status).toBeEmptyDOMElement();
    expect(onRemoveChips).not.toHaveBeenCalled();
  });

  it('lets the caller own the selection', async () => {
    const user = userEvent.setup();
    const onRemoveChips = vi.fn();
    const onSelectionChange = vi.fn();

    render(
      <ChipsCombobox.Root
        aria-label="Recipients"
        chipKeys={['a', 'b']}
        selection={{ anchorKey: 'a', focusKey: 'a', keys: ['a'] }}
        onSelectionChange={onSelectionChange}
        onRemoveChips={onRemoveChips}
      >
        <ChipsCombobox.Chip chipKey="a">Ada</ChipsCombobox.Chip>
        <ChipsCombobox.Chip chipKey="b">Bob</ChipsCombobox.Chip>
        <ChipsCombobox.Input aria-label="Add people" />
      </ChipsCombobox.Root>,
    );

    await user.click(screen.getByRole('textbox', { name: 'Add people' }));
    await user.keyboard('{Backspace}');

    expect(onRemoveChips).toHaveBeenCalledExactlyOnceWith(['a']);
    expect(onSelectionChange).toHaveBeenLastCalledWith(null);
  });

  it('leaves plain clicks to the caller when selectOnClick is false', async () => {
    const user = userEvent.setup();
    const onChipClick = vi.fn();
    const onSelectionChange = vi.fn();

    render(
      <ChipsCombobox.Root
        aria-label="Recipients"
        chipKeys={['a']}
        onSelectionChange={onSelectionChange}
      >
        <ChipsCombobox.Chip
          chipKey="a"
          selectOnClick={false}
          onClick={onChipClick}
        >
          Ada
        </ChipsCombobox.Chip>
        <ChipsCombobox.Input aria-label="Add people" />
      </ChipsCombobox.Root>,
    );

    await user.click(screen.getByText('Ada'));

    expect(onChipClick).toHaveBeenCalledOnce();
    expect(onSelectionChange).not.toHaveBeenCalled();

    await user.keyboard('{Meta>}');
    await user.click(screen.getByText('Ada'));
    await user.keyboard('{/Meta}');

    expect(onSelectionChange).toHaveBeenLastCalledWith({
      anchorKey: 'a',
      focusKey: 'a',
      keys: ['a'],
    });
  });

  it('shows inert chips without remove buttons while read-only', async () => {
    const { user, input, status } = setup({ readOnly: true });

    await user.click(screen.getByText('Ada'));
    fireEvent.keyDown(input, { key: 'Backspace' });

    expect(input).toHaveAttribute('readonly');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(status).toBeEmptyDOMElement();
  });
});
