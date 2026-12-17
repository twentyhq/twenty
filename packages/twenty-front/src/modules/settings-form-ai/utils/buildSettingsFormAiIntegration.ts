import { i18n } from '@lingui/core';
import { isNonEmptyString, isString, isUndefined } from '@sniptt/guards';
import { type SettingsFormAiValue } from 'twenty-shared/ai';

import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import {
  type SettingsFormDefinition,
  type SettingsFormFieldAi,
} from '@/settings/types/SettingsFormDefinition';

const toTextOrNull = (value: unknown) =>
  isNonEmptyString(value) ? value : null;

const toFormValue = <TForm>(
  ai: SettingsFormFieldAi<unknown, TForm>,
  aiValue: SettingsFormAiValue,
) =>
  ai.fromAiValue
    ? ai.fromAiValue(aiValue)
    : (toTextOrNull(aiValue) ?? (ai.isNullable ? '' : undefined));

export const buildSettingsFormAiIntegration = <
  TForm extends { values: object },
>({
  definition,
  form,
  onUpdate,
  ...integration
}: Pick<
  SettingsFormAiIntegration,
  'formType' | 'examplePrompt' | 'validationErrors' | 'context'
> & {
  definition: SettingsFormDefinition<TForm>;
  form: TForm;
  onUpdate: (update: Partial<TForm['values']>) => void;
}): SettingsFormAiIntegration => {
  const formValues: TForm['values'] = form.values;
  const fields = Object.keys(definition).flatMap((name) => {
    const key = name as keyof TForm['values'];
    const { label, ai } = definition[key];

    return isString(ai)
      ? []
      : [
          {
            name,
            label,
            ai: ai as SettingsFormFieldAi<unknown, TForm>,
            value: formValues[key],
          },
        ];
  });

  return {
    ...integration,
    editableFields: fields.map(({ name, label, ai }) => ({
      name,
      label: i18n._(label),
      description: ai.description,
      type: ai.type,
      isNullable: ai.isNullable,
      options: 'getOptions' in ai ? ai.getOptions(form) : undefined,
    })),
    values: Object.fromEntries(
      fields.map(({ name, ai, value }) => [
        name,
        (ai.toAiValue ?? toTextOrNull)(value),
      ]),
    ),
    isValueAccepted: (fieldName, update) =>
      fields.some(
        ({ name, ai }) =>
          name === fieldName &&
          !isUndefined(toFormValue(ai, update[fieldName])),
      ),
    onUpdate: (update) =>
      onUpdate(
        Object.fromEntries(
          fields.flatMap(({ name, ai }) => {
            const aiValue = update[name];

            if (isUndefined(aiValue)) {
              return [];
            }

            const value = toFormValue(ai, aiValue);

            return isUndefined(value) ? [] : [[name, value]];
          }),
        ) as Partial<TForm['values']>,
      ),
  };
};
