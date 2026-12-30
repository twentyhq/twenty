import { t } from '@lingui/core/macro';

export const getCoreWebhookEventsText = (operations: string[]): string =>
  operations.includes('*.*') ? t`All record events` : operations.join(', ');
