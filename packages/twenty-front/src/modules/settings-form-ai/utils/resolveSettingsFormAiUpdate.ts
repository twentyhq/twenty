import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
} from 'twenty-shared/ai';

import { type SettingsFormAiFieldUpdateOutcome } from '@/settings-form-ai/types/SettingsFormAiFieldUpdateOutcome';

type SettingsFormAiValues = SettingsFormAiForm['values'];

export const resolveSettingsFormAiUpdate = ({
  update,
  editableFields,
  currentValues,
  valuesKnownToAssistant,
}: {
  update: SettingsFormAiValues;
  editableFields: SettingsFormAiEditableField[];
  currentValues: SettingsFormAiValues;
  valuesKnownToAssistant: SettingsFormAiValues;
}): {
  appliedValues: SettingsFormAiValues;
  outcomes: SettingsFormAiFieldUpdateOutcome[];
} => {
  const outcomes = Object.keys(update).map(
    (fieldName): SettingsFormAiFieldUpdateOutcome => ({
      fieldName,
      label:
        editableFields.find(({ name }) => name === fieldName)?.label ??
        fieldName,
      status:
        (currentValues[fieldName] ?? null) ===
        (valuesKnownToAssistant[fieldName] ?? null)
          ? 'APPLIED'
          : 'REJECTED_EDITED_BY_USER',
    }),
  );

  return {
    appliedValues: Object.fromEntries(
      outcomes
        .filter(({ status }) => status === 'APPLIED')
        .map(({ fieldName }) => [fieldName, update[fieldName]]),
    ),
    outcomes,
  };
};
