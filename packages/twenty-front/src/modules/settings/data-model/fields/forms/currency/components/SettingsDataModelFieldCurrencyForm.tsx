import { Controller, useFormContext } from 'react-hook-form';
import { z } from 'zod';

import {
  fieldMetadataCurrencyFormat,
  type FieldCurrencyFormat,
} from '@/object-record/record-field/ui/types/FieldMetadata';
import { currencyFieldDefaultValueSchema } from '@/object-record/record-field/ui/validation-schemas/currencyFieldDefaultValueSchema';
import { currencyFieldSettingsSchema } from '@/object-record/record-field/ui/validation-schemas/currencyFieldSettingsSchema';
import { SettingsCardSeparator } from '@/settings/components/SettingsCardSeparator';
import { SettingsOptionCardContentCounter } from '@/settings/components/SettingsOptions/SettingsOptionCardContentCounter';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { CURRENCY_MAXIMUM_DECIMALS } from '@/object-record/record-field/ui/constants/CurrencyMaximumDecimals';
import { useCurrencySettingsFormInitialValues } from '@/settings/data-model/fields/forms/currency/hooks/useCurrencySettingsFormInitialValues';
import { Select } from '@/ui/input/components/Select';
import { useCurrencies } from '@/ui/input/components/internal/hooks/useCurrencies';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { IconCheckbox, IconCurrencyDollar, IconDecimal } from 'twenty-ui/icon';
import { DEFAULT_DECIMAL_VALUE } from '@/localization/utils/formatNumber';
import { CURRENCY_FORMAT_SELECT_OPTIONS } from '@/settings/data-model/fields/forms/currency/constants/CurrencyFormatSelectOptions';
import { SETTINGS_CURRENCY_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/currency/constants/SettingsCurrencyFieldFormDefinition';
import { applySimpleQuotesToString } from '~/utils/string/applySimpleQuotesToString';

export const settingsDataModelFieldCurrencyFormSchema = z.object({
  defaultValue: currencyFieldDefaultValueSchema,
  settings: currencyFieldSettingsSchema,
});

export type SettingsDataModelFieldCurrencyFormValues = z.infer<
  typeof settingsDataModelFieldCurrencyFormSchema
>;

type SettingsDataModelFieldCurrencyFormProps = {
  disabled?: boolean;
  existingFieldMetadataId: string;
};

export const SettingsDataModelFieldCurrencyForm = ({
  disabled,
  existingFieldMetadataId,
}: SettingsDataModelFieldCurrencyFormProps) => {
  const { t } = useLingui();
  const currencies = useCurrencies();
  const {
    initialAmountMicrosValue,
    initialCurrencyCodeValue,
    initialSettingsValue,
  } = useCurrencySettingsFormInitialValues({
    existingFieldMetadataId,
  });
  const { control } =
    useFormContext<SettingsDataModelFieldCurrencyFormValues>();

  return (
    <>
      <Controller
        name="defaultValue.amountMicros"
        control={control}
        defaultValue={initialAmountMicrosValue}
        render={() => <></>}
      />
      <Controller
        name="defaultValue.currencyCode"
        control={control}
        defaultValue={initialCurrencyCodeValue}
        render={({ field: { onChange, value } }) => (
          <SettingsOptionCardContentSelect
            Icon={IconCurrencyDollar}
            title={t(
              SETTINGS_CURRENCY_FIELD_FORM_DEFINITION.currencyCode.label,
            )}
            description={t`Choose the default currency that will apply`}
          >
            <Select<string>
              dropdownWidth={220}
              value={value}
              onChange={onChange}
              disabled={disabled}
              dropdownId="object-field-default-value-select-currency"
              options={currencies.map(({ value, ...rest }) => ({
                ...rest,
                value: applySimpleQuotesToString(value),
              }))}
              selectSizeVariant="small"
              withSearchInput={true}
            />
          </SettingsOptionCardContentSelect>
        )}
      />
      <SettingsCardSeparator />
      <Controller
        name="settings"
        control={control}
        defaultValue={initialSettingsValue}
        render={({ field: { onChange, value } }) => {
          const format = value?.format ?? fieldMetadataCurrencyFormat[0];
          const decimals = value?.decimals ?? DEFAULT_DECIMAL_VALUE;
          const example = (1000).toFixed(decimals);

          return (
            <>
              <SettingsOptionCardContentSelect
                Icon={IconCheckbox}
                title={t(SETTINGS_CURRENCY_FIELD_FORM_DEFINITION.format.label)}
                description={t`Choose between Short and Full`}
              >
                <Select<FieldCurrencyFormat>
                  dropdownWidth={140}
                  value={format}
                  onChange={(newFormat) =>
                    onChange({
                      format: newFormat,
                      decimals:
                        newFormat === fieldMetadataCurrencyFormat[0]
                          ? DEFAULT_DECIMAL_VALUE
                          : decimals,
                    })
                  }
                  disabled={disabled}
                  dropdownId="object-field-format-select"
                  options={CURRENCY_FORMAT_SELECT_OPTIONS.map((option) => ({
                    ...option,
                    label: t(option.label),
                  }))}
                  selectSizeVariant="small"
                  withSearchInput={false}
                />
              </SettingsOptionCardContentSelect>
              <SettingsCardSeparator />
              {format === 'full' && (
                <SettingsOptionCardContentCounter
                  Icon={IconDecimal}
                  title={t(
                    SETTINGS_CURRENCY_FIELD_FORM_DEFINITION.decimals.label,
                  )}
                  description={plural(decimals, {
                    one: `E.g. ${example} for # decimal`,
                    other: `E.g. ${example} for # decimals`,
                  })}
                  value={decimals}
                  onChange={(newDecimals: number) =>
                    onChange({ format, decimals: newDecimals })
                  }
                  disabled={disabled}
                  minValue={0}
                  maxValue={CURRENCY_MAXIMUM_DECIMALS}
                />
              )}
            </>
          );
        }}
      />
    </>
  );
};
