import { type MessageDescriptor } from '@lingui/core';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiValue,
} from 'twenty-shared/ai';

type SettingsFormFieldAiType<TForm> =
  | { type: 'TEXT' | 'ICON' }
  | { type: 'LIST'; itemColors: readonly string[] }
  | {
      type: 'SELECT' | 'MULTI_SELECT';
      getOptions: (form: TForm) => SettingsFormAiEditableField['options'];
    };

type SettingsFormFieldAiConversion<TValue> = {
  toAiValue: (value: TValue) => SettingsFormAiValue;
  fromAiValue: (aiValue: SettingsFormAiValue) => TValue | undefined;
};

type IsPlainText<TValue> = [TValue, string] extends [
  string | null | undefined,
  TValue,
]
  ? true
  : false;

export type SettingsFormFieldAi<TValue, TForm> =
  SettingsFormFieldAiType<TForm> &
    Pick<SettingsFormAiEditableField, 'isNullable' | 'description'> &
    Partial<SettingsFormFieldAiConversion<TValue>> & {
      getDescription?: (form: TForm) => string;
      isAvailable?: (form: TForm) => boolean;
    };

type SettingsFormFieldAiWithRequiredConversion<TValue, TForm> =
  SettingsFormFieldAi<TValue, TForm> & SettingsFormFieldAiConversion<TValue>;

export type SettingsFormDefinition<TForm extends { values: object }> = {
  [TKey in keyof Required<TForm['values']>]: {
    label: MessageDescriptor;
    ai:
      | (IsPlainText<TForm['values'][TKey]> extends true
          ? SettingsFormFieldAi<TForm['values'][TKey], TForm>
          : SettingsFormFieldAiWithRequiredConversion<
              TForm['values'][TKey],
              TForm
            >)
      | 'NOT_FILLED';
  };
};
