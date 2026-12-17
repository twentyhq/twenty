import { FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getFieldTypeSettingsFormAi } from '@/settings/data-model/fields/forms/utils/getFieldTypeSettingsFormAi';
import { FieldMetadataType } from '~/generated-metadata/graphql';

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

describe('getFieldTypeSettingsFormAi', () => {
  it('should expose the number type and decimals and turn an update into settings', () => {
    const typeSettingsFormAi = getFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.NUMBER,
      values: { settings: { type: 'number', decimals: 0 } },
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
    const typeSettingsFormAi = getFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.NUMBER,
      values: { settings: { type: 'number', decimals: 3 } },
    });

    expect(
      typeSettingsFormAi?.toFormValues({
        numberType: 'shortNumber',
        decimals: '2',
      }),
    ).toEqual({ settings: { type: 'shortNumber', decimals: 0 } });
  });

  it.each([
    {
      fieldType: FieldMetadataType.NUMBER,
      settings: { type: 'shortNumber' as const },
      formatField: 'numberType',
      formatWithDecimals: 'number',
    },
    {
      fieldType: FieldMetadataType.CURRENCY,
      settings: { format: 'short' as const },
      formatField: 'currencyFormat',
      formatWithDecimals: 'full',
    },
  ])(
    'should refuse decimals while a short $fieldType has none',
    ({ fieldType, settings, formatField, formatWithDecimals }) => {
      const typeSettingsFormAi = getFieldTypeSettingsFormAi({
        fieldType,
        values: { settings },
      });
      const isDecimalsAccepted = (update: Record<string, string>) =>
        typeSettingsFormAi?.isValueAccepted?.('decimals', update);

      expect(isDecimalsAccepted({ decimals: '2' })).toBe(false);
      expect(isDecimalsAccepted({ decimals: '0' })).toBe(true);
      expect(
        isDecimalsAccepted({
          [formatField]: formatWithDecimals,
          decimals: '2',
        }),
      ).toBe(true);
    },
  );

  it('should ignore number settings outside the allowed values', () => {
    const typeSettingsFormAi = getFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.NUMBER,
      values: { settings: { type: 'number', decimals: 0 } },
    });

    expect(
      typeSettingsFormAi?.toFormValues({
        numberType: 'scientific',
        decimals: '101',
      }),
    ).toEqual({});
  });

  it('should set the default currency without dropping the default amount', () => {
    const typeSettingsFormAi = getFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.CURRENCY,
      values: {
        defaultValue: { amountMicros: null, currencyCode: "'USD'" },
        settings: { format: 'short', decimals: 0 },
      },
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
    const typeSettingsFormAi = getFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.DATE_TIME,
      values: {
        settings: { displayFormat: FieldDateDisplayFormat.USER_SETTINGS },
      },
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

  it('should refuse a date format that formats nothing, and the display that needs it', () => {
    const getRefusedFieldNames = ({
      customUnicodeDateFormat,
      update,
    }: {
      customUnicodeDateFormat?: string;
      update: Record<string, string>;
    }) => {
      const typeSettingsFormAi = getFieldTypeSettingsFormAi({
        fieldType: FieldMetadataType.DATE,
        values: { settings: { customUnicodeDateFormat } },
      });

      return Object.keys(update).filter(
        (fieldName) =>
          !typeSettingsFormAi?.isValueAccepted?.(fieldName, update),
      );
    };
    const unusableUpdate = {
      label: 'Signed on',
      displayFormat: 'CUSTOM',
      customDateFormat: 'DD/MM/YYYY',
    };

    expect(getRefusedFieldNames({ update: unusableUpdate })).toEqual([
      'displayFormat',
      'customDateFormat',
    ]);
    expect(
      getRefusedFieldNames({
        customUnicodeDateFormat: 'd-MMM-y',
        update: unusableUpdate,
      }),
    ).toEqual(['customDateFormat']);
    expect(
      getRefusedFieldNames({
        update: { displayFormat: 'CUSTOM', customDateFormat: 'dd/MM/yyyy' },
      }),
    ).toEqual([]);
  });

  it('should not switch to a custom date display without a usable format', () => {
    const typeSettingsFormAi = getFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.DATE,
      values: {
        settings: { displayFormat: FieldDateDisplayFormat.USER_SETTINGS },
      },
    });

    expect(
      typeSettingsFormAi?.toFormValues({
        displayFormat: 'CUSTOM',
        customDateFormat: 'DD/MM/YYYY',
      }),
    ).toEqual({});
  });

  it('should turn a boolean default value into a boolean', () => {
    const typeSettingsFormAi = getFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.BOOLEAN,
      values: { defaultValue: true },
    });

    expect(typeSettingsFormAi?.values).toEqual({ defaultValue: 'true' });
    expect(typeSettingsFormAi?.toFormValues({ defaultValue: 'false' })).toEqual(
      { defaultValue: false },
    );
  });

  it('should set or clear the default country of an address', () => {
    const typeSettingsFormAi = getFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.ADDRESS,
      values: { defaultValue: addressDefaultValue },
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
    const typeSettingsFormAi = getFieldTypeSettingsFormAi({
      fieldType: FieldMetadataType.PHONES,
      values: { defaultValue: phonesDefaultValue },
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
      getFieldTypeSettingsFormAi({
        fieldType: FieldMetadataType.RATING,
        values: {},
      }),
    ).toBeUndefined();
  });
});
