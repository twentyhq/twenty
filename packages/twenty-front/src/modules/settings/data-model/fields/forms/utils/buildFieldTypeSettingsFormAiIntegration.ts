import { isBoolean, isNonEmptyString, isString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { DEFAULT_DECIMAL_VALUE } from '@/localization/utils/formatNumber';
import {
  type FieldCurrencyFormat,
  FieldDateDisplayFormat,
  type FieldNumberVariant,
} from '@/object-record/record-field/ui/types/FieldMetadata';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SETTINGS_ADDRESS_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/address/constants/SettingsAddressFieldFormDefinition';
import { SETTINGS_BOOLEAN_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/boolean/constants/SettingsBooleanFieldFormDefinition';
import { SETTINGS_CURRENCY_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/currency/constants/SettingsCurrencyFieldFormDefinition';
import { SETTINGS_DATE_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/date/constants/SettingsDateFieldFormDefinition';
import { SETTINGS_NUMBER_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/number/constants/SettingsNumberFieldFormDefinition';
import { SETTINGS_PHONES_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/phones/constants/SettingsPhonesFieldFormDefinition';
import {
  type SettingsAddressFieldForm,
  type SettingsBooleanFieldForm,
  type SettingsCurrencyFieldForm,
  type SettingsDateFieldForm,
  type SettingsNumberFieldForm,
  type SettingsPhonesFieldForm,
} from '@/settings/data-model/fields/forms/types/SettingsFieldTypeForms';
import { countryCodeToCallingCode } from '@/settings/data-model/fields/preview/utils/getPhonesFieldPreviewValue';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { applySimpleQuotesToString } from '~/utils/string/applySimpleQuotesToString';
import { stripSimpleQuotesFromString } from '~/utils/string/stripSimpleQuotesFromString';

export type FieldTypeSettingsFormAiValues = {
  settings?: {
    type?: FieldNumberVariant | null;
    format?: FieldCurrencyFormat;
    decimals?: number | null;
    displayFormat?: FieldDateDisplayFormat;
    customUnicodeDateFormat?: string;
  };
  defaultValue?:
    | boolean
    | string
    | string[]
    | {
        amountMicros?: number | null;
        currencyCode?: SettingsCurrencyFieldForm['values']['currencyCode'];
        addressCountry?: string | null;
        primaryPhoneCountryCode?: string | null;
        primaryPhoneCallingCode?: string | null;
      }
    | null;
};

export const buildFieldTypeSettingsFormAiIntegration = ({
  fieldType,
  values: { settings, defaultValue },
  onUpdate,
  ...integration
}: Pick<
  SettingsFormAiIntegration,
  'formType' | 'examplePrompt' | 'validationErrors' | 'context'
> & {
  fieldType: FieldMetadataType;
  values: FieldTypeSettingsFormAiValues;
  onUpdate: (update: FieldTypeSettingsFormAiValues) => void;
}): SettingsFormAiIntegration | undefined => {
  const compositeDefaultValue = isPlainObject(defaultValue)
    ? defaultValue
    : undefined;

  const getUpdateHandler =
    <TUpdate extends object>(
      toFormValues: (update: TUpdate) => FieldTypeSettingsFormAiValues,
    ) =>
    (update: TUpdate) => {
      if (Object.keys(update).length > 0) {
        onUpdate(toFormValues(update));
      }
    };

  switch (fieldType) {
    case FieldMetadataType.NUMBER: {
      const numberSettings = {
        type: settings?.type ?? 'number',
        decimals: settings?.decimals ?? DEFAULT_DECIMAL_VALUE,
      };

      return buildSettingsFormAiIntegration<SettingsNumberFieldForm>({
        ...integration,
        definition: SETTINGS_NUMBER_FIELD_FORM_DEFINITION,
        form: { values: numberSettings },
        isValueAccepted: (key, update) =>
          key !== 'decimals' ||
          update.decimals === DEFAULT_DECIMAL_VALUE ||
          (update.type ?? numberSettings.type) !== 'shortNumber',
        onUpdate: getUpdateHandler((update) => {
          const updatedSettings = { ...numberSettings, ...update };

          return {
            settings: {
              ...settings,
              ...updatedSettings,
              ...(updatedSettings.type === 'shortNumber' && {
                decimals: DEFAULT_DECIMAL_VALUE,
              }),
            },
          };
        }),
      });
    }
    case FieldMetadataType.CURRENCY: {
      const currencySettings = {
        format: settings?.format ?? 'short',
        decimals: settings?.decimals ?? DEFAULT_DECIMAL_VALUE,
      };

      return buildSettingsFormAiIntegration<SettingsCurrencyFieldForm>({
        ...integration,
        definition: SETTINGS_CURRENCY_FIELD_FORM_DEFINITION,
        form: {
          values: {
            currencyCode: compositeDefaultValue?.currencyCode,
            ...currencySettings,
          },
        },
        isValueAccepted: (key, update) =>
          key !== 'decimals' ||
          update.decimals === DEFAULT_DECIMAL_VALUE ||
          (update.format ?? currencySettings.format) !== 'short',
        onUpdate: getUpdateHandler(({ currencyCode, ...settingsUpdate }) => {
          const updatedSettings = { ...currencySettings, ...settingsUpdate };

          return {
            ...(isString(currencyCode) && {
              defaultValue: {
                ...compositeDefaultValue,
                amountMicros: compositeDefaultValue?.amountMicros ?? null,
                currencyCode,
              },
            }),
            ...(Object.keys(settingsUpdate).length > 0 && {
              settings: {
                ...settings,
                ...updatedSettings,
                ...(updatedSettings.format === 'short' && {
                  decimals: DEFAULT_DECIMAL_VALUE,
                }),
              },
            }),
          };
        }),
      });
    }
    case FieldMetadataType.DATE:
    case FieldMetadataType.DATE_TIME: {
      const isCustomDateFormatMissing = (
        update: SettingsDateFieldForm['values'],
      ) =>
        update.displayFormat === FieldDateDisplayFormat.CUSTOM &&
        !isNonEmptyString(
          update.customUnicodeDateFormat ?? settings?.customUnicodeDateFormat,
        );

      return buildSettingsFormAiIntegration<SettingsDateFieldForm>({
        ...integration,
        definition: SETTINGS_DATE_FIELD_FORM_DEFINITION,
        form: { values: settings ?? {} },
        isValueAccepted: (key, update) =>
          key !== 'displayFormat' || !isCustomDateFormatMissing(update),
        onUpdate: getUpdateHandler((update) =>
          isCustomDateFormatMissing(update)
            ? {}
            : { settings: { ...settings, ...update } },
        ),
      });
    }
    case FieldMetadataType.BOOLEAN:
      return buildSettingsFormAiIntegration<SettingsBooleanFieldForm>({
        ...integration,
        definition: SETTINGS_BOOLEAN_FIELD_FORM_DEFINITION,
        form: {
          values: {
            defaultValue: isBoolean(defaultValue) ? defaultValue : undefined,
          },
        },
        onUpdate: getUpdateHandler((update) => update),
      });
    case FieldMetadataType.ADDRESS:
      return buildSettingsFormAiIntegration<SettingsAddressFieldForm>({
        ...integration,
        definition: SETTINGS_ADDRESS_FIELD_FORM_DEFINITION,
        form: { values: compositeDefaultValue ?? {} },
        onUpdate: getUpdateHandler(({ addressCountry }) => ({
          defaultValue: { ...compositeDefaultValue, addressCountry },
        })),
      });
    case FieldMetadataType.PHONES:
      return buildSettingsFormAiIntegration<SettingsPhonesFieldForm>({
        ...integration,
        definition: SETTINGS_PHONES_FIELD_FORM_DEFINITION,
        form: { values: compositeDefaultValue ?? {} },
        onUpdate: getUpdateHandler(({ primaryPhoneCountryCode }) => ({
          defaultValue: {
            ...compositeDefaultValue,
            primaryPhoneCountryCode,
            primaryPhoneCallingCode: applySimpleQuotesToString(
              countryCodeToCallingCode(
                stripSimpleQuotesFromString(primaryPhoneCountryCode ?? ''),
              ),
            ),
          },
        })),
      });
    default:
      return undefined;
  }
};
