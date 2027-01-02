import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { RelationType } from 'twenty-shared/types';

import { useOpenMorphRelationManyToOneFieldInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useOpenMorphRelationManyToOneFieldInput';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMorphRelationMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { singleRecordPickerSelectedIdComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSelectedIdComponentState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';

const recordId = 'note-target-id';
const fieldName = 'target';
const fieldDefinition = {
  metadata: {
    fieldName,
    relationType: RelationType.MANY_TO_ONE,
    morphRelations: [
      {
        targetObjectMetadata: {
          nameSingular: 'company',
          namePlural: 'companies',
        },
      },
    ],
  },
} as FieldDefinition<FieldMorphRelationMetadata>;

it('selects the current related record each time the field opens', () => {
  const store = createStore();
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  const { result } = renderHook(
    () => useOpenMorphRelationManyToOneFieldInput(),
    { wrapper: Wrapper },
  );
  const openWithCompany = (targetCompany: { id: string } | null) => {
    act(() => {
      store.set(recordStoreFamilyState.atomFamily(recordId), {
        id: recordId,
        __typename: 'NoteTarget',
        targetCompany,
      });
      result.current.openMorphRelationManyToOneFieldInput({
        recordId,
        fieldDefinition,
      });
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
