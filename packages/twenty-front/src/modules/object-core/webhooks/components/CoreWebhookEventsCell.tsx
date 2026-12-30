import { useLingui } from '@lingui/react/macro';

import { CoreWebhookTextCell } from '@/object-core/webhooks/components/CoreWebhookTextCell';

type CoreWebhookEventsCellProps = {
  operations: string[];
};

export const CoreWebhookEventsCell = ({
  operations,
}: CoreWebhookEventsCellProps) => {
  const { t } = useLingui();

  return (
    <CoreWebhookTextCell
      text={
        operations.includes('*.*')
          ? t`All record events`
          : operations.join(', ')
      }
    />
  );
};
