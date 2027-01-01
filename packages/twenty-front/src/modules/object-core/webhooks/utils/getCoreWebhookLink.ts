import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

export const getCoreWebhookLink = ({ id }: { id: string }) =>
  getAppPath(AppPath.WebhookShowPage, { webhookId: id });
