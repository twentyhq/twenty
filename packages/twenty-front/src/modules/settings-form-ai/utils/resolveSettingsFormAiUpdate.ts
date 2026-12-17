import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
} from 'twenty-shared/ai';

import { type SettingsFormAiFieldUpdateOutcome } from '@/settings-form-ai/types/SettingsFormAiFieldUpdateOutcome';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type SettingsFormAiValues = SettingsFormAiForm['values'];

export const resolveSettingsFormAiUpdate = ({
  update,
  editableFields,
  currentValues,
  valuesKnownToAssistant,
  resolveIconName,
  isValueAccepted = () => true,
}: {
  update: SettingsFormAiValues;
  editableFields: SettingsFormAiEditableField[];
  currentValues: SettingsFormAiValues;
  valuesKnownToAssistant: SettingsFormAiValues;
  resolveIconName: (requestedIconName: string) => string | null;
  isValueAccepted?: SettingsFormAiIntegration['isValueAccepted'];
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

  const isEditedByUser = (fieldName: string) =>
    !isDeeplyEqual(
      currentValues[fieldName] ?? null,
      valuesKnownToAssistant[fieldName] ?? null,
      { strict: true },
    );

  const valuesNotEditedByUser = Object.fromEntries(
    Object.entries(resolvedValues).filter(
      ([fieldName]) => !isEditedByUser(fieldName),
    ),
  );

  const getStatus = ({
    fieldName,
    field,
  }: {
    fieldName: string;
    field: SettingsFormAiEditableField | undefined;
  }): SettingsFormAiFieldUpdateOutcome['status'] => {
    if (isEditedByUser(fieldName)) {
      return 'REJECTED_EDITED_BY_USER';
    }

    if (field?.type === 'ICON' && !isDefined(resolvedValues[fieldName])) {
      return 'REJECTED_UNKNOWN_ICON';
    }

    if (!isValueAccepted(fieldName, valuesNotEditedByUser)) {
      return 'REJECTED_BY_FORM';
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
