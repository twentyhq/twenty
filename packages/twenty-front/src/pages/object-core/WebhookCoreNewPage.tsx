import { CoreWebhookContent } from '@/object-core/webhooks/components/CoreWebhookContent';
import { CoreObjectPermissionGate } from '@/object-core/components/CoreObjectPermissionGate';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { WebhookFormMode } from '@/webhooks/constants/WebhookFormMode';

export const WebhookCoreNewPage = () => (
  <CoreObjectPermissionGate permissionFlag={PermissionFlagType.WEBHOOK_READ}>
    <CoreWebhookContent mode={WebhookFormMode.Create} />
  </CoreObjectPermissionGate>
);
