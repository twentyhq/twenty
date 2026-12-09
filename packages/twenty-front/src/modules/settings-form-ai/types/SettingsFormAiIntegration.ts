import { type SettingsFormAiForm } from 'twenty-shared/ai';

import { type SettingsFormAiFormType } from '~/generated-metadata/graphql';

export type SettingsFormAiIntegration = SettingsFormAiForm & {
  formType: SettingsFormAiFormType;
  onUpdate: (update: SettingsFormAiForm['values']) => void;
};
