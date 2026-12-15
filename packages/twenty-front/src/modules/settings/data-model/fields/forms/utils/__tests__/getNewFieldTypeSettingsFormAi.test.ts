import { FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getNewFieldTypeSettingsFormAi } from '@/settings/data-model/fields/forms/utils/getNewFieldTypeSettingsFormAi';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const countries = [
  { countryCode: 'FR' as const, countryName: 'France' },
  { countryCode: 'DE' as const, countryName: 'Germany' },
];

const addressDefaultValue = {
  addressStreet1: "''",
  addressCity: 'Paris',
  addressCountry: null,
};

const phonesDefaultValue = {
  primaryPhoneNumber: "''",
  primaryPhoneCountryCode: "'DE'",
  primaryPhoneCallingCode: "'+49'",
};

describe('getNewFieldTypeSettingsFormAi', () => {
  it('should expose the number type and decimals and turn an update into settings', () => {
    const typeSettingsFormAi = getNewFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.NUMBER,
      values: { settings: { type: 'number', decimals: 0 } },
      countries,
    });

    expect(typeSettingsFormAi?.values).toEqual({
      numberType: 'number',
      decimals: '0',
    });
    expect(
      typeSettingsFormAi?.toFormValues({
        numberType: 'percentage',
        decimals: '2',
      }),
    ).toEqual({ settings: { type: 'percentage', decimals: 2 } });
  });

  it('should reset the decimals of a short number like the form does', () => {
    const typeSettingsFormAi = getNewFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.NUMBER,
      values: { settings: { type: 'number', decimals: 3 } },
      countries,
    });

    expect(
      typeSettingsFormAi?.toFormValues({
        numberType: 'shortNumber',
        decimals: '2',
      }),
    ).toEqual({ settings: { type: 'shortNumber', decimals: 0 } });
  });

  it('should ignore number settings outside the allowed values', () => {
    const typeSettingsFormAi = getNewFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.NUMBER,
      values: { settings: { type: 'number', decimals: 0 } },
      countries,
    });

    expect(
      typeSettingsFormAi?.toFormValues({
        numberType: 'scientific',
        decimals: '101',
      }),
    ).toEqual({});
  });

  it('should set the default currency without dropping the default amount', () => {
    const typeSettingsFormAi = getNewFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.CURRENCY,
      values: {
        defaultValue: { amountMicros: null, currencyCode: "'USD'" },
        settings: { format: 'short', decimals: 0 },
      },
      countries,
    });

    expect(typeSettingsFormAi?.values).toEqual({
      defaultCurrency: 'USD',
      currencyFormat: 'short',
      decimals: '0',
    });
    expect(
      typeSettingsFormAi?.toFormValues({
        defaultCurrency: 'EUR',
        currencyFormat: 'full',
        decimals: '2',
      }),
    ).toEqual({
      defaultValue: { amountMicros: null, currencyCode: "'EUR'" },
      settings: { format: 'full', decimals: 2 },
    });
  });

  it('should only take a custom date format that formats a date', () => {
    const typeSettingsFormAi = getNewFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.DATE_TIME,
      values: {
        settings: { displayFormat: FieldDateDisplayFormat.USER_SETTINGS },
      },
      countries,
    });

    expect(
      typeSettingsFormAi?.toFormValues({
        displayFormat: 'CUSTOM',
        customDateFormat: 'd-MMM-y',
      }),
    ).toEqual({
      settings: { displayFormat: 'CUSTOM', customUnicodeDateFormat: 'd-MMM-y' },
    });
    expect(
      typeSettingsFormAi?.toFormValues({
        displayFormat: 'RELATIVE',
        customDateFormat: 'YYYY',
      }),
    ).toEqual({ settings: { displayFormat: 'RELATIVE' } });
  });

  it('should not switch to a custom date display without a usable format', () => {
    const typeSettingsFormAi = getNewFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.DATE,
      values: {
        settings: { displayFormat: FieldDateDisplayFormat.USER_SETTINGS },
      },
      countries,
    });

    expect(
      typeSettingsFormAi?.toFormValues({
        displayFormat: 'CUSTOM',
        customDateFormat: 'DD/MM/YYYY',
      }),
    ).toEqual({});
  });

  it('should turn a boolean default value into a boolean', () => {
    const typeSettingsFormAi = getNewFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.BOOLEAN,
      values: { defaultValue: true },
      countries,
    });

    expect(typeSettingsFormAi?.values).toEqual({ defaultValue: 'true' });
    expect(typeSettingsFormAi?.toFormValues({ defaultValue: 'false' })).toEqual(
      { defaultValue: false },
    );
  });

  it('should set or clear the default country of an address', () => {
    const typeSettingsFormAi = getNewFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.ADDRESS,
      values: { defaultValue: addressDefaultValue },
      countries,
    });

    expect(typeSettingsFormAi?.values).toEqual({ defaultCountry: null });
    expect(
      typeSettingsFormAi?.toFormValues({ defaultCountry: 'France' }),
    ).toEqual({
      defaultValue: { ...addressDefaultValue, addressCountry: "'France'" },
    });
    expect(typeSettingsFormAi?.toFormValues({ defaultCountry: null })).toEqual({
      defaultValue: { ...addressDefaultValue, addressCountry: "''" },
    });
    expect(
      typeSettingsFormAi?.toFormValues({ defaultCountry: 'Atlantis' }),
    ).toEqual({});
  });

  it('should set the default country and calling code of a phone', () => {
    const typeSettingsFormAi = getNewFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.PHONES,
      values: { defaultValue: phonesDefaultValue },
      countries,
    });

    expect(typeSettingsFormAi?.values).toEqual({ defaultCountry: 'DE' });
    expect(typeSettingsFormAi?.toFormValues({ defaultCountry: 'FR' })).toEqual({
      defaultValue: {
        ...phonesDefaultValue,
        primaryPhoneCountryCode: "'FR'",
        primaryPhoneCallingCode: "'+33'",
      },
    });
  });

  it('should have no type settings for a type without them', () => {
    expect(
      getNewFieldTypeSettingsFormAi({
        fieldType: FieldMetadataType.RATING,
        values: {},
        countries,
      }),
    ).toBeUndefined();
  });
});
