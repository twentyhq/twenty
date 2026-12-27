import { t } from '@lingui/core/macro';

import { type SettingsFormFieldAi } from '@/settings/types/SettingsFormDefinition';

export const SETTINGS_FORM_AI_BOOLEAN_FIELD = {
  type: 'SELECT',
  isNullable: false,
  getOptions: () => [
    { value: 'true', label: t`True` },
    { value: 'false', label: t`False` },
  ],
  toAiValue: (value) => String(value ?? false),
  fromAiValue: (aiValue) =>
    aiValue === 'true' || aiValue === 'false' ? aiValue === 'true' : undefined,
} as const satisfies SettingsFormFieldAi<
  boolean | undefined,
  { values: object }
>;
