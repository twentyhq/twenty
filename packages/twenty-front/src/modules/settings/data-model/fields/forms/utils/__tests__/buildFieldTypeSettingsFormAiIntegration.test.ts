import { type SettingsFormAiForm } from 'twenty-shared/ai';

import { FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import {
  buildFieldTypeSettingsFormAiIntegration,
  type FieldTypeSettingsFormAiValues,
} from '@/settings/data-model/fields/forms/utils/buildFieldTypeSettingsFormAiIntegration';
import {
  FieldMetadataType,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';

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

const buildIntegration = (
  fieldType: FieldMetadataType,
  values: FieldTypeSettingsFormAiValues,
  onUpdate = jest.fn(),
) =>
  buildFieldTypeSettingsFormAiIntegration({
    formType: SettingsFormAiFormType.FIELD,
    examplePrompt: '',
    validationErrors: [],
    context: {},
    fieldType,
    values,
    onUpdate,
  });

const getFormUpdates = (
  fieldType: FieldMetadataType,
  values: FieldTypeSettingsFormAiValues,
  update: SettingsFormAiForm['values'],
) => {
  const onUpdate = jest.fn();

  buildIntegration(fieldType, values, onUpdate)?.onUpdate(update);

  return onUpdate.mock.calls.map(([formUpdate]) => formUpdate);
};

const getRefusedFieldNames = (
  fieldType: FieldMetadataType,
  settings: FieldTypeSettingsFormAiValues['settings'],
  update: SettingsFormAiForm['values'],
) => {
  const appliedFieldNames =
    buildIntegration(fieldType, { settings })?.onUpdate(update)
      .appliedFieldNames ?? [];

  return Object.keys(update).filter(
    (fieldName) => !appliedFieldNames.includes(fieldName),
  );
};

describe('buildFieldTypeSettingsFormAiIntegration', () => {
  it('should expose the number type and decimals and turn an update into settings', () => {
    const values = { settings: { type: 'number' as const, decimals: 0 } };

    expect(buildIntegration(FieldMetadataType.NUMBER, values)?.values).toEqual({
      type: 'number',
      decimals: '0',
    });
    expect(
      getFormUpdates(FieldMetadataType.NUMBER, values, {
        type: 'percentage',
        decimals: '2',
      }),
    ).toEqual([{ settings: { type: 'percentage', decimals: 2 } }]);
  });

  it('should reset the decimals of a short number like the form does', () => {
    expect(
      getFormUpdates(
        FieldMetadataType.NUMBER,
        { settings: { type: 'number', decimals: 3 } },
        { type: 'shortNumber', decimals: '2' },
      ),
    ).toEqual([{ settings: { type: 'shortNumber', decimals: 0 } }]);
  });

  it('should refuse decimals while a short number or amount has none', () => {
    const shortNumber = { type: 'shortNumber' as const };
    const shortAmount = { format: 'short' as const };

    expect(
      getRefusedFieldNames(FieldMetadataType.NUMBER, shortNumber, {
        decimals: '2',
      }),
    ).toEqual(['decimals']);
    expect(
      getRefusedFieldNames(FieldMetadataType.NUMBER, shortNumber, {
        decimals: '0',
      }),
    ).toEqual([]);
    expect(
      getRefusedFieldNames(FieldMetadataType.NUMBER, shortNumber, {
        type: 'number',
        decimals: '2',
      }),
    ).toEqual([]);
    expect(
      getRefusedFieldNames(FieldMetadataType.CURRENCY, shortAmount, {
        decimals: '2',
      }),
    ).toEqual(['decimals']);
    expect(
      getRefusedFieldNames(FieldMetadataType.CURRENCY, shortAmount, {
        format: 'full',
        decimals: '2',
      }),
    ).toEqual([]);
  });

  it('should refuse a date format that formats nothing, and the display that needs it', () => {
    const unusableUpdate = {
      displayFormat: 'CUSTOM',
      customUnicodeDateFormat: 'DD/MM/YYYY',
    };

    expect(
      getRefusedFieldNames(FieldMetadataType.DATE, {}, unusableUpdate),
    ).toEqual(['displayFormat', 'customUnicodeDateFormat']);
    expect(
      getRefusedFieldNames(
        FieldMetadataType.DATE,
        { customUnicodeDateFormat: 'd-MMM-y' },
        unusableUpdate,
      ),
    ).toEqual(['customUnicodeDateFormat']);
    expect(
      getRefusedFieldNames(
        FieldMetadataType.DATE,
        {},
        { displayFormat: 'CUSTOM', customUnicodeDateFormat: 'dd/MM/yyyy' },
      ),
    ).toEqual([]);
  });

  it('should ignore number settings outside the allowed values', () => {
    expect(
      getFormUpdates(
        FieldMetadataType.NUMBER,
        { settings: { type: 'number', decimals: 0 } },
        { type: 'scientific', decimals: '101' },
      ),
    ).toEqual([]);
  });

  it('should set the default currency without dropping the default amount', () => {
    const values = {
      defaultValue: { amountMicros: null, currencyCode: "'USD'" as const },
      settings: { format: 'short' as const, decimals: 0 },
    };

    expect(
      buildIntegration(FieldMetadataType.CURRENCY, values)?.values,
    ).toEqual({
      currencyCode: 'USD',
      format: 'short',
      decimals: '0',
    });
    expect(
      getFormUpdates(FieldMetadataType.CURRENCY, values, {
        currencyCode: 'EUR',
        format: 'full',
        decimals: '2',
      }),
    ).toEqual([
      {
        defaultValue: { amountMicros: null, currencyCode: "'EUR'" },
        settings: { format: 'full', decimals: 2 },
      },
    ]);
  });

  it('should only take a custom date format that formats a date', () => {
    const values = {
      settings: { displayFormat: FieldDateDisplayFormat.USER_SETTINGS },
    };

    expect(
      getFormUpdates(FieldMetadataType.DATE_TIME, values, {
        displayFormat: 'CUSTOM',
        customUnicodeDateFormat: 'd-MMM-y',
      }),
    ).toEqual([
      {
        settings: {
          displayFormat: 'CUSTOM',
          customUnicodeDateFormat: 'd-MMM-y',
        },
      },
    ]);
    expect(
      getFormUpdates(FieldMetadataType.DATE_TIME, values, {
        displayFormat: 'RELATIVE',
        customUnicodeDateFormat: 'YYYY',
      }),
    ).toEqual([{ settings: { displayFormat: 'RELATIVE' } }]);
  });

  it('should not switch to a custom date display without a usable format', () => {
    expect(
      getFormUpdates(
        FieldMetadataType.DATE,
        { settings: { displayFormat: FieldDateDisplayFormat.USER_SETTINGS } },
        { displayFormat: 'CUSTOM', customUnicodeDateFormat: 'DD/MM/YYYY' },
      ),
    ).toEqual([]);
  });

  it('should turn a boolean default value into a boolean', () => {
    const values = { defaultValue: true };

    expect(buildIntegration(FieldMetadataType.BOOLEAN, values)?.values).toEqual(
      { defaultValue: 'true' },
    );
    expect(
      getFormUpdates(FieldMetadataType.BOOLEAN, values, {
        defaultValue: 'false',
      }),
    ).toEqual([{ defaultValue: false }]);
  });

  it('should set or clear the default country of an address', () => {
    const values = { defaultValue: addressDefaultValue };

    expect(buildIntegration(FieldMetadataType.ADDRESS, values)?.values).toEqual(
      { addressCountry: null },
    );
    expect(
      getFormUpdates(FieldMetadataType.ADDRESS, values, {
        addressCountry: 'France',
      }),
    ).toEqual([
      { defaultValue: { ...addressDefaultValue, addressCountry: "'France'" } },
    ]);
    expect(
      getFormUpdates(FieldMetadataType.ADDRESS, values, {
        addressCountry: null,
      }),
    ).toEqual([
      { defaultValue: { ...addressDefaultValue, addressCountry: "''" } },
    ]);
    expect(
      getFormUpdates(FieldMetadataType.ADDRESS, values, {
        addressCountry: 'Atlantis',
      }),
    ).toEqual([]);
  });

  it('should set the default country and calling code of a phone', () => {
    const values = { defaultValue: phonesDefaultValue };

    expect(buildIntegration(FieldMetadataType.PHONES, values)?.values).toEqual({
      primaryPhoneCountryCode: 'DE',
    });
    expect(
      getFormUpdates(FieldMetadataType.PHONES, values, {
        primaryPhoneCountryCode: 'FR',
      }),
    ).toEqual([
      {
        defaultValue: {
          ...phonesDefaultValue,
          primaryPhoneCountryCode: "'FR'",
          primaryPhoneCallingCode: "'+33'",
        },
      },
    ]);
  });

  it('should have no type settings for a type without them', () => {
    expect(buildIntegration(FieldMetadataType.RATING, {})).toBeUndefined();
  });
});
