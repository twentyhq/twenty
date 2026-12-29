import { type WebhookFormValues } from '@/settings/developers/validation-schemas/webhookFormSchema';
import { cleanAndFormatOperations } from './cleanAndFormatOperations';

export const createWebhookInput = (formValues: WebhookFormValues) => ({
  ...formValues,
  targetUrl: formValues.targetUrl.trim(),
  operations: cleanAndFormatOperations(formValues.operations),
});
