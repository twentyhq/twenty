import { CoreWebhookContent } from '@/object-core/webhooks/components/CoreWebhookContent';
import { CoreWebhooksPermissionGate } from '@/object-core/webhooks/components/CoreWebhooksPermissionGate';
import { WebhookFormMode } from '@/webhooks/constants/WebhookFormMode';

export const WebhookCoreNewPage = () => (
  <CoreWebhooksPermissionGate>
    <CoreWebhookContent mode={WebhookFormMode.Create} />
  </CoreWebhooksPermissionGate>
);
