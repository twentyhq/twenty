import { useParams } from 'react-router-dom';

import { CoreWebhookContent } from '@/object-core/webhooks/components/CoreWebhookContent';
import { WebhookFormMode } from '@/webhooks/constants/WebhookFormMode';

export const CoreWebhookShowContent = () => {
  const { webhookId } = useParams<{ webhookId: string }>();

  return (
    <CoreWebhookContent
      key={webhookId}
      mode={WebhookFormMode.Edit}
      webhookId={webhookId}
    />
  );
};
