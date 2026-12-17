import { i18n } from '@lingui/core';
import { isString, isUndefined } from '@sniptt/guards';

import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { toTextOrNull } from '@/settings-form-ai/utils/toTextOrNull';
import {
  type SettingsFormDefinition,
  type SettingsFormFieldAi,
} from '@/settings/types/SettingsFormDefinition';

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

    if (isString(ai)) {
      return [];
    }

    const fieldAi = ai as SettingsFormFieldAi<unknown, TForm>;

    return (fieldAi.isAvailable?.(form) ?? true)
      ? [{ name, label, ai: fieldAi, value: formValues[key] }]
      : [];
  });

  return {
    ...integration,
    editableFields: fields.map(({ name, label, ai }) => ({
      name,
      label: i18n._(label),
      description: ai.getDescription?.(form) ?? ai.description,
      type: ai.type,
      isNullable: ai.isNullable,
      options: 'getOptions' in ai ? ai.getOptions(form) : undefined,
      itemColors: 'itemColors' in ai ? [...ai.itemColors] : undefined,
    })),
    values: Object.fromEntries(
      fields.map(({ name, ai, value }) => [
        name,
        (ai.toAiValue ?? toTextOrNull)(value),
      ]),
    ),
    onUpdate: (update) =>
      onUpdate(
        Object.fromEntries(
          fields.flatMap(({ name, ai }) => {
            const aiValue = update[name];

            if (isUndefined(aiValue)) {
              return [];
            }

            const value = ai.fromAiValue
              ? ai.fromAiValue(aiValue)
              : (toTextOrNull(aiValue) ?? (ai.isNullable ? '' : undefined));

            return isUndefined(value) ? [] : [[name, value]];
          }),
        ) as Partial<TForm['values']>,
      ),
  };
};
