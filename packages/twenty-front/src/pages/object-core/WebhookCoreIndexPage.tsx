import { CoreWebhooksIndexContent } from '@/object-core/webhooks/components/CoreWebhooksIndexContent';
import { CoreWebhooksPermissionGate } from '@/object-core/webhooks/components/CoreWebhooksPermissionGate';

export const WebhookCoreIndexPage = () => (
  <CoreWebhooksPermissionGate>
    <CoreWebhooksIndexContent />
  </CoreWebhooksPermissionGate>
);
