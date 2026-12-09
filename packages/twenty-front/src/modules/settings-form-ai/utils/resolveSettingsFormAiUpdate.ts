import { isString } from '@sniptt/guards';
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
  isKnownIcon,
}: {
  update: SettingsFormAiValues;
  editableFields: SettingsFormAiEditableField[];
  currentValues: SettingsFormAiValues;
  valuesKnownToAssistant: SettingsFormAiValues;
  isKnownIcon: (iconName: string) => boolean;
}): {
  appliedValues: SettingsFormAiValues;
  outcomes: SettingsFormAiFieldUpdateOutcome[];
} => {
  const getStatus = ({
    fieldName,
    field,
  }: {
    fieldName: string;
    field: SettingsFormAiEditableField | undefined;
  }): SettingsFormAiFieldUpdateOutcome['status'] => {
    if (
      (currentValues[fieldName] ?? null) !==
      (valuesKnownToAssistant[fieldName] ?? null)
    ) {
      return 'REJECTED_EDITED_BY_USER';
    }

    const value = update[fieldName];

    if (field?.type === 'ICON' && isString(value) && !isKnownIcon(value)) {
      return 'REJECTED_UNKNOWN_ICON';
    }

    return 'APPLIED';
  };

  const outcomes = Object.keys(update).map(
    (fieldName): SettingsFormAiFieldUpdateOutcome => {
      const field = editableFields.find(({ name }) => name === fieldName);

      return {
        fieldName,
        label: field?.label ?? fieldName,
        status: getStatus({ fieldName, field }),
      };
    },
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
