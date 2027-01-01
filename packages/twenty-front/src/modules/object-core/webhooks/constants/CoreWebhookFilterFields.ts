import { msg } from '@lingui/core/macro';
import { IconBolt, IconLink, IconTextSize } from 'twenty-ui/icon';

import { type CoreObjectFilterField } from '@/object-core/filters/types/CoreObjectFilterField';
import { type CoreWebhookFilterFieldKey } from '@/object-core/webhooks/types/CoreWebhookFilterFieldKey';

export const CORE_WEBHOOK_FILTER_FIELDS: CoreObjectFilterField<CoreWebhookFilterFieldKey>[] =
  [
    { key: 'TARGET_URL', label: msg`URL`, filterType: 'TEXT', Icon: IconLink },
    { key: 'EVENTS', label: msg`Events`, filterType: 'TEXT', Icon: IconBolt },
    {
      key: 'DESCRIPTION',
      label: msg`Description`,
      filterType: 'TEXT',
      Icon: IconTextSize,
    },
  ];
