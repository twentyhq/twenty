import { act, renderHook } from '@testing-library/react';

import { useEmailRecipientsField } from '@/activities/emails/recipients/hooks/useEmailRecipientsField';
import { type EmailRecipient } from '@/activities/emails/recipients/types/EmailRecipient';

const setup = (initialRecipients: EmailRecipient[] = []) => {
  const onChange = jest.fn();

  const view = renderHook(
    ({ recipients }: { recipients: EmailRecipient[] }) =>
      useEmailRecipientsField({ recipients, onChange }),
    { initialProps: { recipients: initialRecipients } },
  );

  return { view, onChange };
};

describe('useEmailRecipientsField', () => {
  it('should commit typed input as parsed recipients', () => {
    const { view, onChange } = setup();

    act(() => {
      view.result.current.setInputValue('Jane Doe <jane@example.com>');
    });
    act(() => {
      view.result.current.commitInput();
    });

    expect(onChange).toHaveBeenCalledWith([
      { address: 'jane@example.com', displayName: 'Jane Doe' },
    ]);
    expect(view.result.current.inputValue).toBe('');
  });

  it('should not call onChange when committing an empty buffer', () => {
    const { view, onChange } = setup();

    act(() => {
      view.result.current.commitInput();
    });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('should flash the existing chip instead of adding a duplicate', () => {
    const { view, onChange } = setup([{ address: 'jane@example.com' }]);

    act(() => {
      view.result.current.setInputValue('JANE@example.com');
    });
    act(() => {
      view.result.current.commitInput();
    });

    expect(onChange).toHaveBeenCalledWith([{ address: 'jane@example.com' }]);
    expect(view.result.current.chipFlash?.chipKey).toBe('jane@example.com');
  });

  it('should replace the edited chip on commit', () => {
    const { view, onChange } = setup([
      { address: 'a@example.com' },
      { address: 'b@example.com' },
    ]);

    act(() => {
      view.result.current.beginEditingChip(0);
    });

    expect(view.result.current.inputValue).toBe('a@example.com');

    act(() => {
      view.result.current.setInputValue('c@example.com');
    });
    act(() => {
      view.result.current.commitInput();
    });

    expect(onChange).toHaveBeenCalledWith([
      { address: 'c@example.com', displayName: undefined },
      { address: 'b@example.com' },
    ]);
    expect(view.result.current.editingIndex).toBeNull();
  });

  it('should remove the edited chip when committed empty', () => {
    const { view, onChange } = setup([
      { address: 'a@example.com' },
      { address: 'b@example.com' },
    ]);

    act(() => {
      view.result.current.beginEditingChip(0);
    });
    act(() => {
      view.result.current.setInputValue('   ');
    });
    act(() => {
      view.result.current.commitInput();
    });

    expect(onChange).toHaveBeenCalledWith([{ address: 'b@example.com' }]);
  });

  it('should restore the chip untouched when editing is cancelled', () => {
    const { view, onChange } = setup([{ address: 'a@example.com' }]);

    act(() => {
      view.result.current.beginEditingChip(0);
    });
    act(() => {
      view.result.current.setInputValue('changed@example.com');
    });
    act(() => {
      view.result.current.cancelEditing();
    });

    expect(onChange).not.toHaveBeenCalled();
    expect(view.result.current.editingIndex).toBeNull();
    expect(view.result.current.inputValue).toBe('');
  });

  it('should keep the selection on the same recipients after a reorder', () => {
    const { view } = setup([
      { address: 'a@example.com' },
      { address: 'b@example.com' },
      { address: 'c@example.com' },
    ]);

    act(() => {
      view.result.current.setChipSelection({
        anchorKey: 'a@example.com',
        focusKey: 'b@example.com',
        keys: ['a@example.com', 'b@example.com'],
      });
    });

    expect(view.result.current.selectedChipIndices).toEqual([0, 1]);
    expect(view.result.current.selectionFocusIndex).toBe(1);

    view.rerender({
      recipients: [
        { address: 'b@example.com' },
        { address: 'c@example.com' },
        { address: 'a@example.com' },
      ],
    });

    expect(view.result.current.selectedChipIndices).toEqual([0, 2]);
    expect(view.result.current.selectionFocusIndex).toBe(0);
  });

  it('should drop selected indices that no longer exist after recipients shrink', () => {
    const { view } = setup([
      { address: 'a@example.com' },
      { address: 'b@example.com' },
    ]);

    act(() => {
      view.result.current.setChipSelection({
        anchorKey: 'a@example.com',
        focusKey: 'b@example.com',
        keys: ['a@example.com', 'b@example.com'],
      });
    });

    view.rerender({ recipients: [{ address: 'a@example.com' }] });

    expect(view.result.current.selectedChipIndices).toEqual([0]);
    expect(view.result.current.selectionFocusIndex).toBeNull();
  });

  it('should remove recipients by key', () => {
    const { view, onChange } = setup([
      { address: 'a@example.com' },
      { address: 'b@example.com' },
      { address: 'c@example.com' },
    ]);

    act(() => {
      view.result.current.removeRecipientsByKeys([
        'a@example.com',
        'c@example.com',
      ]);
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith([{ address: 'b@example.com' }]);
  });

  it('should keep editing the same chip when an earlier one is removed', () => {
    const { view } = setup([
      { address: 'a@example.com' },
      { address: 'b@example.com' },
    ]);

    act(() => {
      view.result.current.beginEditingChip(1);
    });
    act(() => {
      view.result.current.removeRecipientsByKeys(['a@example.com']);
    });

    expect(view.result.current.editingIndex).toBe(0);
  });

  it('should clear the selection when a chip starts being edited', () => {
    const { view } = setup([{ address: 'a@example.com' }]);

    act(() => {
      view.result.current.setChipSelection({
        anchorKey: 'a@example.com',
        focusKey: 'a@example.com',
        keys: ['a@example.com'],
      });
    });
    act(() => {
      view.result.current.beginEditingChip(0);
    });

    expect(view.result.current.chipSelection).toBeNull();
  });

  it('should add a picked suggestion as a recipient', () => {
    const { view, onChange } = setup([{ address: 'a@example.com' }]);

    act(() => {
      view.result.current.addRecipient({
        address: 'jane@example.com',
        displayName: 'Jane Doe',
      });
    });

    expect(onChange).toHaveBeenCalledWith([
      { address: 'a@example.com' },
      { address: 'jane@example.com', displayName: 'Jane Doe' },
    ]);
    expect(view.result.current.inputValue).toBe('');
  });
});
