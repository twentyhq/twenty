import { CoreWebhookShowContent } from '@/object-core/webhooks/components/CoreWebhookShowContent';
import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const WebhookCoreShowPage = () => (
  <CoreObjectPermissionGate permissionFlag={PermissionFlagType.WEBHOOK_READ}>
    <CoreWebhookShowContent />
  </CoreObjectPermissionGate>
);
