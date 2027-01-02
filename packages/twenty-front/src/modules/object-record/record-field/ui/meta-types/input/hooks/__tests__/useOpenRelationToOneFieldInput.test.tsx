import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';

import { useOpenRelationToOneFieldInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useOpenRelationToOneFieldInput';
import { singleRecordPickerSelectedIdComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSelectedIdComponentState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';

const recordId = 'person-id';
const fieldName = 'company';

it('selects the current related record each time the field opens', () => {
  const store = createStore();
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  const { result } = renderHook(() => useOpenRelationToOneFieldInput(), {
    wrapper: Wrapper,
  });
  const openWithCompany = (company: { id: string } | null) => {
    act(() => {
      store.set(recordStoreFamilyState.atomFamily(recordId), {
        id: recordId,
        __typename: 'Person',
        company,
      });
      result.current.openRelationToOneFieldInput({ recordId, fieldName });
    });

    return store.get(
      singleRecordPickerSelectedIdComponentState.atomFamily({
        instanceId: getRecordFieldInputInstanceId({ recordId, fieldName }),
      }),
    );
  };

  expect(openWithCompany({ id: 'company-id' })).toBe('company-id');
  expect(openWithCompany(null)).toBeUndefined();
});
