import { CoreWebhookTextCell } from '@/object-core/webhooks/components/CoreWebhookTextCell';
import { getCoreWebhookEventsText } from '@/object-core/webhooks/utils/getCoreWebhookEventsText';

type CoreWebhookEventsCellProps = {
  operations: string[];
};

export const CoreWebhookEventsCell = ({
  operations,
}: CoreWebhookEventsCellProps) => (
  <CoreWebhookTextCell text={getCoreWebhookEventsText(operations)} />
);
