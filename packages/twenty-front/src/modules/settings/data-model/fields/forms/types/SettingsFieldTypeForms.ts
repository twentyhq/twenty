import { type FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { type SettingsDataModelFieldTextFormValues } from '@/settings/data-model/fields/forms/address/components/SettingsDataModelFieldAddressForm';
import { type SettingsDataModelFieldBooleanFormValues } from '@/settings/data-model/fields/forms/boolean/components/SettingsDataModelFieldBooleanForm';
import { type SettingsDataModelFieldCurrencyFormValues } from '@/settings/data-model/fields/forms/currency/components/SettingsDataModelFieldCurrencyForm';
import { type SettingsDataModelFieldDateFormValues } from '@/settings/data-model/fields/forms/date/components/SettingsDataModelFieldDateForm';
import { type SettingsDataModelFieldNumberFormValues } from '@/settings/data-model/fields/forms/number/components/SettingsDataModelFieldNumberForm';
import { type SettingsDataModelFieldPhonesFormValues } from '@/settings/data-model/fields/forms/phones/components/SettingsDataModelFieldPhonesForm';

export type SettingsNumberFieldForm = {
  values: Partial<SettingsDataModelFieldNumberFormValues['settings']>;
};

export type SettingsCurrencyFieldForm = {
  values: Partial<
    Omit<
      SettingsDataModelFieldCurrencyFormValues['defaultValue'],
      'amountMicros'
    > &
      SettingsDataModelFieldCurrencyFormValues['settings']
  >;
};

export type SettingsDateFieldForm = {
  values: { displayFormat?: FieldDateDisplayFormat } & Partial<
    Omit<
      Extract<
        SettingsDataModelFieldDateFormValues['settings'],
        { displayFormat: FieldDateDisplayFormat.CUSTOM }
      >,
      'displayFormat'
    >
  >;
};

export type SettingsBooleanFieldForm = {
  values: Partial<SettingsDataModelFieldBooleanFormValues>;
};

export type SettingsAddressFieldForm = {
  values: Partial<
    Pick<
      SettingsDataModelFieldTextFormValues['defaultValue'],
      'addressCountry'
    > &
      SettingsDataModelFieldTextFormValues['settings']
  >;
};

export type SettingsPhonesFieldForm = {
  values: Partial<
    Pick<
      SettingsDataModelFieldPhonesFormValues['defaultValue'],
      'primaryPhoneCountryCode'
    >
  >;
};
