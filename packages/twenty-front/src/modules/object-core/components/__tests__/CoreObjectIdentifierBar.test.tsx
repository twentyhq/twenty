import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CoreObjectIdentifierBar } from '@/object-core/components/CoreObjectIdentifierBar';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { type NewRecordTitleCellToOpen } from '@/object-record/record-title-cell/types/NewRecordTitleCellToOpen';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const RECORD_ID = 'f1c3a2b4-0d5e-4f6a-8b7c-9d0e1f2a3b4c';

const renderIdentifierBar = ({
  newRecordTitleCellToOpen,
  name = null,
}: {
  newRecordTitleCellToOpen: NewRecordTitleCellToOpen | null;
  name?: string | null;
}) => {
  const onRename = jest.fn().mockResolvedValue(true);

  const Wrapper = getJestMetadataAndApolloMocksWrapper({
    onInitializeJotaiStore: (store) => {
      store.set(newRecordTitleCellToOpenState.atom, newRecordTitleCellToOpen);
    },
  });

  const onAddTriggerClick = jest.fn();

  render(
    <>
      <CoreObjectIdentifierBar
        recordId={RECORD_ID}
        name={name}
        namePlaceholder="Untitled"
        onRename={onRename}
      />
      <button onClick={onAddTriggerClick}>Add a Trigger</button>
    </>,
    { wrapper: Wrapper },
  );

  return { onRename, onAddTriggerClick };
};

describe('CoreObjectIdentifierBar', () => {
  it('opens the name in edit mode when the record was just created', async () => {
    const { onRename } = renderIdentifierBar({
      newRecordTitleCellToOpen: { recordId: RECORD_ID, fieldName: 'name' },
    });

    const nameInput = await screen.findByRole('textbox');

    await waitFor(() => expect(nameInput).toHaveFocus());
    expect(jotaiStore.get(newRecordTitleCellToOpenState.atom)).toBeNull();

    await userEvent.keyboard('Lead follow-up{Enter}');

    expect(onRename).toHaveBeenCalledTimes(1);
    expect(onRename).toHaveBeenCalledWith('Lead follow-up');
  });

  it('saves the new name and acts on the first click outside it', async () => {
    const { onRename, onAddTriggerClick } = renderIdentifierBar({
      newRecordTitleCellToOpen: { recordId: RECORD_ID, fieldName: 'name' },
    });

    const nameInput = await screen.findByRole('textbox');

    await waitFor(() => expect(nameInput).toHaveFocus());

    await userEvent.keyboard('Lead follow-up');
    await userEvent.click(
      screen.getByRole('button', { name: 'Add a Trigger' }),
    );

    expect(onRename).toHaveBeenCalledWith('Lead follow-up');
    expect(onAddTriggerClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('shows the name as text when another record was just created', () => {
    renderIdentifierBar({
      newRecordTitleCellToOpen: {
        recordId: 'another-record-id',
        fieldName: 'name',
      },
      name: 'Existing workflow',
    });

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('Existing workflow')).toBeInTheDocument();
  });
});
