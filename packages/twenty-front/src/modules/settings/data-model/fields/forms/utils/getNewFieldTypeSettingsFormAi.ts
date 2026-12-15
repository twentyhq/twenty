import { i18n } from '@lingui/core';
import { t } from '@lingui/core/macro';
import { isBoolean, isNonEmptyString, isNull, isObject } from '@sniptt/guards';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
  type SettingsFormAiValue,
} from 'twenty-shared/ai';
import { CurrencyCode } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { DEFAULT_DECIMAL_VALUE } from '@/localization/utils/formatNumber';
import { validateCustomDateFormat } from '@/localization/utils/validateCustomDateFormat';
import {
  type FieldCurrencyFormat,
  FieldDateDisplayFormat,
  fieldMetadataCurrencyFormat,
  type FieldNumberVariant,
} from '@/object-record/record-field/ui/types/FieldMetadata';
import { BOOLEAN_DATA_MODEL_SELECT_OPTIONS } from '@/settings/data-model/fields/forms/boolean/constants/BooleanDataModelSelectOptions';
import { CURRENCY_MAXIMUM_DECIMALS } from '@/object-record/record-field/ui/constants/CurrencyMaximumDecimals';
import { getDisplayFormatLabel } from '@/settings/data-model/fields/forms/date/utils/getDisplayFormatLabel';
import { NUMBER_DATA_MODEL_SELECT_OPTIONS } from '@/settings/data-model/fields/forms/number/constants/NumberDataModelSelectOptions';
import { NUMBER_MAXIMUM_DECIMALS } from '@/settings/data-model/fields/forms/number/constants/NumberMaximumDecimals';
import { countryCodeToCallingCode } from '@/settings/data-model/fields/preview/utils/getPhonesFieldPreviewValue';
import { CURRENCIES } from '@/ui/input/components/internal/currency/constants/Currencies';
import { type Country } from '@/ui/input/components/internal/types/Country';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { applySimpleQuotesToString } from '~/utils/string/applySimpleQuotesToString';
import { stripSimpleQuotesFromString } from '~/utils/string/stripSimpleQuotesFromString';

export type NewFieldTypeSettingsFormAiValues = {
  settings?: {
    type?: FieldNumberVariant | null;
    format?: FieldCurrencyFormat;
    decimals?: number | null;
    displayFormat?: FieldDateDisplayFormat;
    customUnicodeDateFormat?: string;
  };
  defaultValue?:
    | boolean
    | {
        amountMicros?: number | null;
        currencyCode?: string;
        addressCountry?: string | null;
        primaryPhoneCountryCode?: string | null;
        primaryPhoneCallingCode?: string | null;
      }
    | null;
};

type NewFieldTypeSettingsFormAi = {
  editableFields: SettingsFormAiEditableField[];
  values: SettingsFormAiForm['values'];
  toFormValues: (
    update: SettingsFormAiForm['values'],
  ) => NewFieldTypeSettingsFormAiValues;
};

export type NewFieldTypeSettingsFormAiCountry = Pick<
  Country,
  'countryCode' | 'countryName'
>;

const findAllowedValue = <TValue extends string>({
  allowedValues,
  value,
}: {
  allowedValues: readonly TValue[];
  value: SettingsFormAiValue | undefined;
}) => allowedValues.find((allowedValue) => allowedValue === value);

const toDecimals = ({
  hasDecimals,
  decimals,
  currentDecimals,
}: {
  hasDecimals: boolean;
  decimals: string | undefined;
  currentDecimals: number;
}) => {
  if (!hasDecimals) {
    return DEFAULT_DECIMAL_VALUE;
  }

  return isDefined(decimals) ? Number(decimals) : currentDecimals;
};

const getDecimalValues = (maximumDecimals: number) =>
  Array.from({ length: maximumDecimals + 1 }, (_, decimals) =>
    String(decimals),
  );

const getDecimalsEditableField = (
  decimalValues: string[],
): SettingsFormAiEditableField => ({
  name: 'decimals',
  label: t`Number of decimals`,
  type: 'SELECT',
  isNullable: false,
  options: decimalValues.map((value) => ({ value, label: value })),
});

const getNumberSettingsFormAi = ({
  settings,
}: Pick<
  NewFieldTypeSettingsFormAiValues,
  'settings'
>): NewFieldTypeSettingsFormAi => {
  const numberTypes = NUMBER_DATA_MODEL_SELECT_OPTIONS.map(
    ({ value }) => value,
  );
  const decimalValues = getDecimalValues(NUMBER_MAXIMUM_DECIMALS);
  const currentNumberType = settings?.type ?? 'number';
  const currentDecimals = settings?.decimals ?? DEFAULT_DECIMAL_VALUE;

  return {
    editableFields: [
      {
        name: 'numberType',
        label: t`Number type`,
        description: doNotTranslate(
          'percentage shows a stored 0.25 as 25%. shortNumber abbreviates large numbers and has no decimals.',
        ),
        type: 'SELECT',
        isNullable: false,
        options: NUMBER_DATA_MODEL_SELECT_OPTIONS.map(({ value, label }) => ({
          value,
          label: i18n._(label),
        })),
      },
      getDecimalsEditableField(decimalValues),
    ],
    values: {
      numberType: currentNumberType,
      decimals: String(currentDecimals),
    },
    toFormValues: (update) => {
      const numberType = findAllowedValue({
        allowedValues: numberTypes,
        value: update.numberType,
      });
      const decimals = findAllowedValue({
        allowedValues: decimalValues,
        value: update.decimals,
      });

      if (!isDefined(numberType) && !isDefined(decimals)) {
        return {};
      }

      const nextNumberType = numberType ?? currentNumberType;

      return {
        settings: {
          ...settings,
          type: nextNumberType,
          decimals: toDecimals({
            hasDecimals: nextNumberType !== 'shortNumber',
            decimals,
            currentDecimals,
          }),
        },
      };
    },
  };
};

const getCurrencySettingsFormAi = ({
  settings,
  defaultValue,
}: Pick<
  NewFieldTypeSettingsFormAiValues,
  'settings' | 'defaultValue'
>): NewFieldTypeSettingsFormAi => {
  const currencyCodes = CURRENCIES.map(({ value }) => value);
  const decimalValues = getDecimalValues(CURRENCY_MAXIMUM_DECIMALS);
  const currentDefaultValue = isObject(defaultValue) ? defaultValue : undefined;
  const currentFormat = settings?.format ?? fieldMetadataCurrencyFormat[0];
  const currentDecimals = settings?.decimals ?? DEFAULT_DECIMAL_VALUE;

  return {
    editableFields: [
      {
        name: 'defaultCurrency',
        label: t`Default Value`,
        description: doNotTranslate('The currency new amounts get by default.'),
        type: 'SELECT',
        isNullable: false,
        options: CURRENCIES.map(({ value, label }) => ({ value, label })),
      },
      {
        name: 'currencyFormat',
        label: t`Format`,
        description: doNotTranslate(
          'short abbreviates large amounts and has no decimals.',
        ),
        type: 'SELECT',
        isNullable: false,
        options: [
          { value: fieldMetadataCurrencyFormat[0], label: t`Short` },
          { value: fieldMetadataCurrencyFormat[1], label: t`Full` },
        ],
      },
      getDecimalsEditableField(decimalValues),
    ],
    values: {
      defaultCurrency: stripSimpleQuotesFromString(
        currentDefaultValue?.currencyCode ??
          applySimpleQuotesToString(CurrencyCode.USD),
      ),
      currencyFormat: currentFormat,
      decimals: String(currentDecimals),
    },
    toFormValues: (update) => {
      const currencyCode = findAllowedValue({
        allowedValues: currencyCodes,
        value: update.defaultCurrency,
      });
      const format = findAllowedValue({
        allowedValues: fieldMetadataCurrencyFormat,
        value: update.currencyFormat,
      });
      const decimals = findAllowedValue({
        allowedValues: decimalValues,
        value: update.decimals,
      });
      const nextFormat = format ?? currentFormat;

      return {
        ...(isDefined(currencyCode) && {
          defaultValue: {
            ...currentDefaultValue,
            amountMicros: currentDefaultValue?.amountMicros ?? null,
            currencyCode: applySimpleQuotesToString(currencyCode),
          },
        }),
        ...((isDefined(format) || isDefined(decimals)) && {
          settings: {
            ...settings,
            format: nextFormat,
            decimals: toDecimals({
              hasDecimals: nextFormat !== fieldMetadataCurrencyFormat[0],
              decimals,
              currentDecimals,
            }),
          },
        }),
      };
    },
  };
};

const getDateSettingsFormAi = ({
  settings,
}: Pick<
  NewFieldTypeSettingsFormAiValues,
  'settings'
>): NewFieldTypeSettingsFormAi => {
  const displayFormats = Object.values(FieldDateDisplayFormat);
  const currentCustomUnicodeDateFormat = settings?.customUnicodeDateFormat;

  return {
    editableFields: [
      {
        name: 'displayFormat',
        label: t`Display Format`,
        description: doNotTranslate('CUSTOM also needs customDateFormat.'),
        type: 'SELECT',
        isNullable: false,
        options: displayFormats.map((displayFormat) => ({
          value: displayFormat,
          label: getDisplayFormatLabel(displayFormat),
        })),
      },
      {
        name: 'customDateFormat',
        label: t`Date format`,
        description: doNotTranslate(
          'A date-fns format such as d-MMM-y, used when the display format is CUSTOM.',
        ),
        type: 'TEXT',
        isNullable: false,
      },
    ],
    values: {
      displayFormat:
        settings?.displayFormat ?? FieldDateDisplayFormat.USER_SETTINGS,
      customDateFormat: isNonEmptyString(currentCustomUnicodeDateFormat)
        ? currentCustomUnicodeDateFormat
        : null,
    },
    toFormValues: (update) => {
      const displayFormat = findAllowedValue({
        allowedValues: displayFormats,
        value: update.displayFormat,
      });
      const customUnicodeDateFormat =
        isNonEmptyString(update.customDateFormat) &&
        validateCustomDateFormat(update.customDateFormat)
          ? update.customDateFormat
          : undefined;

      const isCustomFormatMissing =
        displayFormat === FieldDateDisplayFormat.CUSTOM &&
        !isNonEmptyString(
          customUnicodeDateFormat ?? currentCustomUnicodeDateFormat,
        );

      if (
        isCustomFormatMissing ||
        (!isDefined(displayFormat) && !isDefined(customUnicodeDateFormat))
      ) {
        return {};
      }

      return {
        settings: {
          ...settings,
          ...(isDefined(displayFormat) && { displayFormat }),
          ...(isDefined(customUnicodeDateFormat) && {
            customUnicodeDateFormat,
          }),
        },
      };
    },
  };
};

const getBooleanSettingsFormAi = ({
  defaultValue,
}: Pick<
  NewFieldTypeSettingsFormAiValues,
  'defaultValue'
>): NewFieldTypeSettingsFormAi => {
  const booleanOptions = BOOLEAN_DATA_MODEL_SELECT_OPTIONS.map(
    ({ value, label }) => ({ value: String(value), label: i18n._(label) }),
  );

  return {
    editableFields: [
      {
        name: 'defaultValue',
        label: t`Default Value`,
        description: doNotTranslate('The value new records get by default.'),
        type: 'SELECT',
        isNullable: false,
        options: booleanOptions,
      },
    ],
    values: {
      defaultValue: String(isBoolean(defaultValue) ? defaultValue : true),
    },
    toFormValues: (update) => {
      const booleanOption = BOOLEAN_DATA_MODEL_SELECT_OPTIONS.find(
        ({ value }) => String(value) === update.defaultValue,
      );

      if (!isDefined(booleanOption)) {
        return {};
      }

      return { defaultValue: booleanOption.value };
    },
  };
};

const getDefaultCountryEditableField = ({
  label,
  options,
}: Pick<
  SettingsFormAiEditableField,
  'label' | 'options'
>): SettingsFormAiEditableField => ({
  name: 'defaultCountry',
  label,
  description: doNotTranslate('Null for no default country.'),
  type: 'SELECT',
  isNullable: true,
  options,
});

const toCountryUpdate = <TCountryKey extends string>({
  value,
  countryKeys,
}: {
  value: SettingsFormAiValue | undefined;
  countryKeys: TCountryKey[];
}) =>
  isNull(value) ? '' : findAllowedValue({ allowedValues: countryKeys, value });

const getAddressSettingsFormAi = ({
  values: { defaultValue },
  countries,
}: {
  values: Pick<NewFieldTypeSettingsFormAiValues, 'defaultValue'>;
  countries: NewFieldTypeSettingsFormAiCountry[];
}): NewFieldTypeSettingsFormAi => {
  const currentDefaultValue = isObject(defaultValue) ? defaultValue : undefined;
  const currentCountryName = stripSimpleQuotesFromString(
    currentDefaultValue?.addressCountry ?? '',
  );

  return {
    editableFields: [
      getDefaultCountryEditableField({
        label: t`Default Country`,
        options: countries.map(({ countryName }) => ({
          value: countryName,
          label: countryName,
        })),
      }),
    ],
    values: {
      defaultCountry: isNonEmptyString(currentCountryName)
        ? currentCountryName
        : null,
    },
    toFormValues: (update) => {
      const countryName = toCountryUpdate({
        value: update.defaultCountry,
        countryKeys: countries.map(({ countryName }) => countryName),
      });

      if (!isDefined(countryName)) {
        return {};
      }

      return {
        defaultValue: {
          ...currentDefaultValue,
          addressCountry: applySimpleQuotesToString(countryName),
        },
      };
    },
  };
};

const getPhonesSettingsFormAi = ({
  values: { defaultValue },
  countries,
}: {
  values: Pick<NewFieldTypeSettingsFormAiValues, 'defaultValue'>;
  countries: NewFieldTypeSettingsFormAiCountry[];
}): NewFieldTypeSettingsFormAi => {
  const currentDefaultValue = isObject(defaultValue) ? defaultValue : undefined;
  const currentCountryCode = stripSimpleQuotesFromString(
    currentDefaultValue?.primaryPhoneCountryCode ?? '',
  );

  return {
    editableFields: [
      getDefaultCountryEditableField({
        label: t`Default Country Code`,
        options: countries.map(({ countryCode, countryName }) => ({
          value: countryCode,
          label: countryName,
        })),
      }),
    ],
    values: {
      defaultCountry: isNonEmptyString(currentCountryCode)
        ? currentCountryCode
        : null,
    },
    toFormValues: (update) => {
      const countryCode = toCountryUpdate({
        value: update.defaultCountry,
        countryKeys: countries.map(({ countryCode }) => countryCode),
      });

      if (!isDefined(countryCode)) {
        return {};
      }

      return {
        defaultValue: {
          ...currentDefaultValue,
          primaryPhoneCountryCode: applySimpleQuotesToString(countryCode),
          primaryPhoneCallingCode: applySimpleQuotesToString(
            countryCodeToCallingCode(countryCode),
          ),
        },
      };
    },
  };
};

export const getNewFieldTypeSettingsFormAi = ({
  fieldType,
  values,
  countries,
}: {
  fieldType: FieldMetadataType;
  values: NewFieldTypeSettingsFormAiValues;
  countries: NewFieldTypeSettingsFormAiCountry[];
}): NewFieldTypeSettingsFormAi | undefined => {
  switch (fieldType) {
    case FieldMetadataType.NUMBER:
      return getNumberSettingsFormAi(values);
    case FieldMetadataType.CURRENCY:
      return getCurrencySettingsFormAi(values);
    case FieldMetadataType.DATE:
    case FieldMetadataType.DATE_TIME:
      return getDateSettingsFormAi(values);
    case FieldMetadataType.BOOLEAN:
      return getBooleanSettingsFormAi(values);
    case FieldMetadataType.ADDRESS:
      return getAddressSettingsFormAi({ values, countries });
    case FieldMetadataType.PHONES:
      return getPhonesSettingsFormAi({ values, countries });
    default:
      return undefined;
  }
};
