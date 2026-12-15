import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
} from 'twenty-shared/ai';

import { type SettingsFormAiFieldUpdateOutcome } from '@/settings-form-ai/types/SettingsFormAiFieldUpdateOutcome';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type SettingsFormAiValues = SettingsFormAiForm['values'];

export const resolveSettingsFormAiUpdate = ({
  update,
  editableFields,
  currentValues,
  valuesKnownToAssistant,
  resolveIconName,
}: {
  update: SettingsFormAiValues;
  editableFields: SettingsFormAiEditableField[];
  currentValues: SettingsFormAiValues;
  valuesKnownToAssistant: SettingsFormAiValues;
  resolveIconName: (requestedIconName: string) => string | null;
}): {
  appliedValues: SettingsFormAiValues;
  outcomes: SettingsFormAiFieldUpdateOutcome[];
} => {
  const resolvedValues = Object.fromEntries(
    Object.entries(update).map(([fieldName, value]) => {
      const field = editableFields.find(({ name }) => name === fieldName);

      return [
        fieldName,
        field?.type === 'ICON' && isString(value)
          ? resolveIconName(value)
          : value,
      ];
    }),
  );

  const getStatus = ({
    fieldName,
    field,
  }: {
    fieldName: string;
    field: SettingsFormAiEditableField | undefined;
  }): SettingsFormAiFieldUpdateOutcome['status'] => {
    if (
      !isDeeplyEqual(
        currentValues[fieldName] ?? null,
        valuesKnownToAssistant[fieldName] ?? null,
        { strict: true },
      )
    ) {
      return 'REJECTED_EDITED_BY_USER';
    }

    if (field?.type === 'ICON' && !isDefined(resolvedValues[fieldName])) {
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
        .map(({ fieldName }) => [fieldName, resolvedValues[fieldName]]),
    ),
    outcomes,
  };
};
