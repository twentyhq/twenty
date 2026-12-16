import type z from 'zod';

import { type settingsFormAiFormSchema } from '@/ai/schemas/settings-form-ai-form-schema';

export type SettingsFormAiForm = z.infer<typeof settingsFormAiFormSchema>;

export type SettingsFormAiEditableField =
  SettingsFormAiForm['editableFields'][number];

export type SettingsFormAiValue = SettingsFormAiForm['values'][string];

export type SettingsFormAiListItem = Extract<
  SettingsFormAiValue,
  unknown[]
>[number];

export type SettingsFormAiValidationError =
  SettingsFormAiForm['validationErrors'][number];
