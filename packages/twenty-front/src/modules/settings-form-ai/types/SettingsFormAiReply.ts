import { type SettingsFormAiFieldUpdateOutcome } from '@/settings-form-ai/types/SettingsFormAiFieldUpdateOutcome';

export type SettingsFormAiReply = {
  runId: string;
  text: string;
  fieldUpdates: SettingsFormAiFieldUpdateOutcome[];
  error: string | null;
  isStopped: boolean;
};
