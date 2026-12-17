import { type SettingsFormAiForm } from 'twenty-shared/ai';

import { type SettingsFormAiFormType } from '~/generated-metadata/graphql';

export type SettingsFormAiIntegration = SettingsFormAiForm & {
  formType: SettingsFormAiFormType;
  examplePrompt: string;
  isValueAccepted?: (
    fieldName: string,
    update: SettingsFormAiForm['values'],
  ) => boolean;
  onUpdate: (update: SettingsFormAiForm['values']) => void;
};
