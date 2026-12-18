import { isNonEmptyString } from '@sniptt/guards';
import { type FieldErrors } from 'react-hook-form';

import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';

export const getSettingsFormAiValidationErrors = (
  errors: FieldErrors,
): SettingsFormAiIntegration['validationErrors'] =>
  Object.entries(errors).flatMap(([field, error]) =>
    isNonEmptyString(error?.message) ? [{ field, message: error.message }] : [],
  );
