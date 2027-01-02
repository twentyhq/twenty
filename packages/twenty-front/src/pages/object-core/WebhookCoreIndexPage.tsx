import { CoreWebhooksIndexContent } from '@/object-core/webhooks/components/CoreWebhooksIndexContent';
import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const WebhookCoreIndexPage = () => (
  <CoreObjectPermissionGate permissionFlag={PermissionFlagType.WEBHOOK_READ}>
    <CoreWebhooksIndexContent />
  </CoreObjectPermissionGate>
);
