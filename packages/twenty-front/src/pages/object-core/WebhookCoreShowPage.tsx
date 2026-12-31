import { CoreWebhookShowContent } from '@/object-core/webhooks/components/CoreWebhookShowContent';
import { CoreWebhooksPermissionGate } from '@/object-core/webhooks/components/CoreWebhooksPermissionGate';

export const WebhookCoreShowPage = () => (
  <CoreWebhooksPermissionGate>
    <CoreWebhookShowContent />
  </CoreWebhooksPermissionGate>
);
