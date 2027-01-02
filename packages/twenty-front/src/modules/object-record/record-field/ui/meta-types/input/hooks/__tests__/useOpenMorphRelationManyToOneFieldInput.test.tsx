import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';

import { formatFieldMetadataItemAsFieldDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsFieldDefinition';
import { useOpenMorphRelationManyToOneFieldInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useOpenMorphRelationManyToOneFieldInput';
import { isFieldMorphRelationManyToOne } from '@/object-record/record-field/ui/types/guards/isFieldMorphRelationManyToOne';
import { singleRecordPickerSelectedIdComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSelectedIdComponentState';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { getRecordFieldInputInstanceId } from '@/object-record/utils/getRecordFieldInputId';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const recordId = 'note-target-id';
const fieldName = 'target';
const noteTargetObjectMetadataItem =
  getMockObjectMetadataItemOrThrow('noteTarget');
const fieldDefinition = formatFieldMetadataItemAsFieldDefinition({
  field: getMockFieldMetadataItemOrThrow({
    objectMetadataItem: noteTargetObjectMetadataItem,
    fieldName,
  }),
  objectMetadataItem: noteTargetObjectMetadataItem,
});

if (!isFieldMorphRelationManyToOne(fieldDefinition)) {
  throw new Error('Expected the note target field to be a morph relation');
}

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
