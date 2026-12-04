import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { RecordFormFieldInputs } from '@/object-record/record-form/components/RecordFormFieldInputs';
import { render } from '@testing-library/react';
import { CurrencyCode } from 'twenty-shared/constants';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const mockRecordFormFieldInput = jest.fn((_: unknown) => null);

jest.mock(
  '@/object-record/record-form/components/RecordFormFieldInput',
  () => ({
    RecordFormFieldInput: (props: unknown) => mockRecordFormFieldInput(props),
  }),
);

const objectMetadataItem = getMockObjectMetadataItemOrThrow('opportunity');

const currencyFieldMetadataItem: FieldMetadataItem = {
  ...getMockFieldMetadataItemOrThrow({
    objectMetadataItem,
    fieldName: 'amount',
  }),
  defaultValue: { amountMicros: null, currencyCode: "'USD'" },
};

const renderInputs = (
  draftRecord: Record<string, unknown>,
  onFieldValueChange = jest.fn(),
) => {
  render(
    <RecordFormFieldInputs
      objectMetadataItem={objectMetadataItem}
      fieldMetadataItems={[currencyFieldMetadataItem]}
      draftRecord={draftRecord}
      onFieldValueChange={onFieldValueChange}
      onFieldValueClear={jest.fn()}
      formInstanceId="record-form"
    />,
  );

  return onFieldValueChange;
};

const getPassedDefaultValue = () =>
  (mockRecordFormFieldInput.mock.calls.at(-1)?.[0] as { defaultValue: unknown })
    .defaultValue;

describe('RecordFormFieldInputs', () => {
  beforeEach(() => {
    mockRecordFormFieldInput.mockClear();
  });

  it('pre-fills the currency field default when the draft has no value yet', () => {
    renderInputs({});

    expect(getPassedDefaultValue()).toEqual({
      amountMicros: null,
      currencyCode: CurrencyCode.USD,
    });
  });

  it('keeps the draft value once the user has entered one', () => {
    renderInputs({
      amount: { amountMicros: 1500000000, currencyCode: CurrencyCode.EUR },
    });

    expect(getPassedDefaultValue()).toEqual({
      amountMicros: 1500000000,
      currencyCode: CurrencyCode.EUR,
    });
  });

  it('does not resurrect the default after the field was cleared', () => {
    renderInputs({ amount: null });

    expect(getPassedDefaultValue()).toBeNull();
  });

  it('seeds the draft with the currency default on mount when the draft has no value yet', () => {
    const onFieldValueChange = renderInputs({});

    expect(onFieldValueChange).toHaveBeenCalledWith('amount', {
      amountMicros: null,
      currencyCode: CurrencyCode.USD,
    });
  });

  it('seeds the draft once the field list arrives after an empty first render', () => {
    const onFieldValueChange = jest.fn();

    const { rerender } = render(
      <RecordFormFieldInputs
        objectMetadataItem={objectMetadataItem}
        fieldMetadataItems={[]}
        draftRecord={{}}
        onFieldValueChange={onFieldValueChange}
        onFieldValueClear={jest.fn()}
        formInstanceId="record-form"
      />,
    );

    expect(onFieldValueChange).not.toHaveBeenCalled();

    rerender(
      <RecordFormFieldInputs
        objectMetadataItem={objectMetadataItem}
        fieldMetadataItems={[currencyFieldMetadataItem]}
        draftRecord={{}}
        onFieldValueChange={onFieldValueChange}
        onFieldValueClear={jest.fn()}
        formInstanceId="record-form"
      />,
    );

    expect(onFieldValueChange).toHaveBeenCalledWith('amount', {
      amountMicros: null,
      currencyCode: CurrencyCode.USD,
    });
  });

  it('does not seed the draft when it already has a value', () => {
    const onFieldValueChange = renderInputs({
      amount: { amountMicros: 1500000000, currencyCode: CurrencyCode.EUR },
    });

    expect(onFieldValueChange).not.toHaveBeenCalled();
  });

  it('pre-fills the address field with its default country', () => {
    const companyObjectMetadataItem =
      getMockObjectMetadataItemOrThrow('company');

    render(
      <RecordFormFieldInputs
        objectMetadataItem={companyObjectMetadataItem}
        fieldMetadataItems={[
          {
            ...getMockFieldMetadataItemOrThrow({
              objectMetadataItem: companyObjectMetadataItem,
              fieldName: 'address',
            }),
            defaultValue: {
              addressStreet1: "''",
              addressStreet2: null,
              addressCity: null,
              addressState: null,
              addressPostcode: null,
              addressCountry: "'Portugal'",
              addressLat: null,
              addressLng: null,
            },
          },
        ]}
        draftRecord={{}}
        onFieldValueChange={jest.fn()}
        onFieldValueClear={jest.fn()}
        formInstanceId="record-form"
      />,
    );

    expect(getPassedDefaultValue()).toEqual(
      expect.objectContaining({
        addressStreet1: '',
        addressCountry: 'Portugal',
      }),
    );
  });

  it('does not seed the draft again after the field was cleared', () => {
    const onFieldValueChange = renderInputs({ amount: null });

    expect(onFieldValueChange).not.toHaveBeenCalled();
  });
});
