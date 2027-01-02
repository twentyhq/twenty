import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';

import { RecordDetailRelationSingleRecordPickerDropdown } from '@/object-record/record-field-list/record-detail-section/relation/components/RecordDetailRelationSingleRecordPickerDropdown';
import { singleRecordPickerSelectedIdComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSelectedIdComponentState';

jest.mock(
  '@/object-record/record-picker/single-record-picker/components/SingleRecordPicker',
  () => ({ SingleRecordPicker: () => null }),
);

it('clears the previous selection when the relation is now empty', async () => {
  const user = userEvent.setup();
  const store = createStore();
  const selectedIdAtom = singleRecordPickerSelectedIdComponentState.atomFamily({
    instanceId: 'dropdown-id',
  });
  const renderPicker = (selectedRecordId: string | undefined) => (
    <Provider store={store}>
      <RecordDetailRelationSingleRecordPickerDropdown
        dropdownId="dropdown-id"
        dropdownTriggerClickableComponent={<button>Edit relation</button>}
        objectNameSingulars={['company']}
        selectedRecordId={selectedRecordId}
        onMorphItemSelected={jest.fn()}
      />
    </Provider>
  );

  const { rerender } = render(renderPicker('company-id'));
  await user.click(screen.getByText('Edit relation'));
  expect(store.get(selectedIdAtom)).toBe('company-id');

  await user.click(screen.getByText('Edit relation'));
  rerender(renderPicker(undefined));
  await user.click(screen.getByText('Edit relation'));
  expect(store.get(selectedIdAtom)).toBeUndefined();
});
