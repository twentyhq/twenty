import { msg } from '@lingui/core/macro';
import {
  IconBolt,
  IconCalendarTime,
  IconLink,
  IconTextSize,
  IconWebhook,
} from 'twenty-ui/icon';

import { CoreObjectNameCell } from '@/object-core/components/cells/CoreObjectNameCell';
import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';
import { CoreWebhookEventsCell } from '@/object-core/webhooks/components/CoreWebhookEventsCell';
import { CoreWebhookTextCell } from '@/object-core/webhooks/components/CoreWebhookTextCell';
import { type CoreWebhookTableRow } from '@/object-core/webhooks/types/CoreWebhookTableRow';
import { FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { DateTimeDisplay } from '@/ui/field/display/components/DateTimeDisplay';

export const CORE_WEBHOOK_TABLE_COLUMNS: CoreObjectTableColumn<CoreWebhookTableRow>[] =
  [
    {
      fieldName: 'targetUrl',
      fieldLabel: msg`URL`,
      FieldIcon: IconLink,
      fieldType: 'string',
      align: 'left',
      gridTrack: 'minmax(200px, 1fr)',
      renderCell: (webhook) => (
        <CoreObjectNameCell
          name={webhook.targetUrl}
          avatarColorSeed={webhook.id}
          avatarShape="square"
          Icon={IconWebhook}
        />
      ),
    },
    {
      fieldName: 'operations',
      fieldLabel: msg`Events`,
      FieldIcon: IconBolt,
      align: 'left',
      gridTrack: '240px',
      renderCell: (webhook) => (
        <CoreWebhookEventsCell operations={webhook.operations} />
      ),
    },
    {
      fieldName: 'description',
      fieldLabel: msg`Description`,
      FieldIcon: IconTextSize,
      fieldType: 'string',
      align: 'left',
      gridTrack: '240px',
      renderCell: (webhook) => (
        <CoreWebhookTextCell text={webhook.description ?? ''} />
      ),
    },
    {
      fieldName: 'updatedAt',
      fieldLabel: msg`Last update`,
      FieldIcon: IconCalendarTime,
      fieldType: 'string',
      align: 'left',
      gridTrack: '150px',
      renderCell: (webhook) => (
        <DateTimeDisplay
          value={webhook.updatedAt}
          dateFieldSettings={{ displayFormat: FieldDateDisplayFormat.RELATIVE }}
        />
      ),
    },
  ];
