import { msg } from '@lingui/core/macro';
import { IconCalendarTime } from 'twenty-ui/icon';

import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';
import { FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { DateTimeDisplay } from '@/ui/field/display/components/DateTimeDisplay';

export const CORE_OBJECT_UPDATED_AT_COLUMN = {
  fieldName: 'updatedAt',
  fieldLabel: msg`Last update`,
  FieldIcon: IconCalendarTime,
  fieldType: 'string',
  align: 'left',
  gridTrack: '150px',
  renderCell: ({ updatedAt }) => (
    <DateTimeDisplay
      value={updatedAt}
      dateFieldSettings={{ displayFormat: FieldDateDisplayFormat.RELATIVE }}
    />
  ),
} satisfies CoreObjectTableColumn<{ updatedAt: string }>;
