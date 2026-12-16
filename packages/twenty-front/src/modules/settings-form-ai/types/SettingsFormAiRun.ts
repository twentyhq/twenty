import { type SettingsFormAiForm } from 'twenty-shared/ai';

export type SettingsFormAiRun = {
  runId: string;
  abortController: AbortController;
  valuesKnownToAssistant: SettingsFormAiForm['values'];
};
