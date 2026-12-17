import { isString } from '@sniptt/guards';
import { type SettingsFormAiForm } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type SettingsFormAiFieldUpdateOutcome } from '@/settings-form-ai/types/SettingsFormAiFieldUpdateOutcome';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type SettingsFormAiValues = SettingsFormAiForm['values'];

export const applySettingsFormAiUpdate = ({
  update,
  integration,
  valuesKnownToAssistant,
  resolveIconName,
}: {
  update: SettingsFormAiValues;
  integration: Pick<
    SettingsFormAiIntegration,
    'editableFields' | 'values' | 'onUpdate'
  >;
  valuesKnownToAssistant: SettingsFormAiValues;
  resolveIconName: (requestedIconName: string) => string | null;
}): SettingsFormAiFieldUpdateOutcome[] => {
  const isEditedByUser = (fieldName: string) =>
    !isDeeplyEqual(
      integration.values[fieldName] ?? null,
      valuesKnownToAssistant[fieldName] ?? null,
      { strict: true },
    );

  const fieldUpdates = integration.editableFields
    .filter(({ name }) => name in update)
    .map(({ name, label, type }) => {
      const requestedValue = update[name];
      const value =
        type === 'ICON' && isString(requestedValue)
          ? resolveIconName(requestedValue)
          : requestedValue;

      const getRejectionStatus = () => {
        if (isEditedByUser(name)) {
          return 'REJECTED_EDITED_BY_USER' as const;
        }

        if (type === 'ICON' && !isDefined(value)) {
          return 'REJECTED_UNKNOWN_ICON' as const;
        }

        return undefined;
      };

      return {
        fieldName: name,
        label,
        value,
        rejectionStatus: getRejectionStatus(),
      };
    });

  const { appliedFieldNames } = integration.onUpdate(
    Object.fromEntries(
      fieldUpdates
        .filter(({ rejectionStatus }) => !isDefined(rejectionStatus))
        .map(({ fieldName, value }) => [fieldName, value]),
    ),
  );

  return fieldUpdates.map(({ fieldName, label, rejectionStatus }) => ({
    fieldName,
    label,
    status:
      rejectionStatus ??
      (appliedFieldNames.includes(fieldName) ? 'APPLIED' : 'REJECTED_BY_FORM'),
  }));
};
