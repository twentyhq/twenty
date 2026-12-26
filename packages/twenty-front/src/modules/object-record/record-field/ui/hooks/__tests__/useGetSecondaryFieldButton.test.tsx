import { renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';

import { textfieldDefinition } from '@/object-record/record-field/ui/__mocks__/fieldDefinitions';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { useGetSecondaryFieldButton } from '@/object-record/record-field/ui/hooks/useGetSecondaryFieldButton';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import {
  type FieldMetadata,
  type FieldRawJsonMetadata,
} from '@/object-record/record-field/ui/types/FieldMetadata';
import { useRecordFieldValue } from '@/object-record/record-store/hooks/useRecordFieldValue';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const mockCopyToClipboard = jest.fn();

jest.mock('~/hooks/useCopyToClipboard', () => ({
  useCopyToClipboard: () => ({ copyToClipboard: mockCopyToClipboard }),
}));

jest.mock('@/activities/emails/hooks/useOpenEmailInAppOrFallback', () => ({
  useOpenEmailInAppOrFallback: () => ({ openEmail: jest.fn() }),
}));

jest.mock('@/object-record/record-store/hooks/useRecordFieldValue', () => ({
  useRecordFieldValue: jest.fn(),
}));

const rawJsonFieldDefinition: FieldDefinition<FieldRawJsonMetadata> = {
  fieldMetadataId: 'fieldMetadataId',
  label: 'Payload',
  iconName: 'IconBraces',
  type: FieldMetadataType.RAW_JSON,
  metadata: {
    fieldName: 'payload',
    objectMetadataNameSingular: 'company',
    placeHolder: '',
  },
};

const getWrapper =
  (fieldDefinition: FieldDefinition<FieldMetadata>) =>
  ({ children }: { children: ReactNode }) => (
    <FieldContext.Provider
      value={{
        fieldDefinition,
        recordId: 'recordId',
        isLabelIdentifier: false,
        isRecordFieldReadOnly: true,
      }}
    >
      {children}
    </FieldContext.Provider>
  );

describe('useGetSecondaryFieldButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('copies the whole formatted value of a JSON field', () => {
    const fieldValue = { company: 'Acme', tags: ['customer'] };
    jest.mocked(useRecordFieldValue).mockReturnValue(fieldValue);

    const { result } = renderHook(() => useGetSecondaryFieldButton(), {
      wrapper: getWrapper(rawJsonFieldDefinition),
    });

    expect(result.current).toHaveLength(1);
    expect(result.current[0].ariaLabel).toBe('Copy as JSON');

    result.current[0].onClick();

    expect(mockCopyToClipboard).toHaveBeenCalledWith(
      JSON.stringify(fieldValue, null, 2),
      'Copied as JSON',
    );
  });

  it('has no button for an empty JSON field', () => {
    jest.mocked(useRecordFieldValue).mockReturnValue(null);

    const { result } = renderHook(() => useGetSecondaryFieldButton(), {
      wrapper: getWrapper(rawJsonFieldDefinition),
    });

    expect(result.current).toEqual([]);
  });

  it('has no button for a text field', () => {
    jest.mocked(useRecordFieldValue).mockReturnValue('Acme');

    const { result } = renderHook(() => useGetSecondaryFieldButton(), {
      wrapper: getWrapper(textfieldDefinition),
    });

    expect(result.current).toEqual([]);
  });
});
