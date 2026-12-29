import { msg } from '@lingui/core/macro';
import {
  IconApps,
  IconBolt,
  IconBrandTypescript,
  IconCalendarTime,
  IconTextSize,
} from 'twenty-ui/icon';

import { AppChip } from '@/applications/components/AppChip';
import { CoreObjectNameCell } from '@/object-core/components/cells/CoreObjectNameCell';
import { CoreLogicFunctionTriggersCell } from '@/object-core/logic-functions/components/CoreLogicFunctionTriggersCell';
import { type CoreLogicFunctionTableRow } from '@/object-core/logic-functions/types/CoreLogicFunctionTableRow';
import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';
import { FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { DateTimeDisplay } from '@/ui/field/display/components/DateTimeDisplay';

export const CORE_LOGIC_FUNCTION_TABLE_COLUMNS: CoreObjectTableColumn<CoreLogicFunctionTableRow>[] =
  [
    {
      fieldName: 'name',
      fieldLabel: msg`Name`,
      FieldIcon: IconTextSize,
      fieldType: 'string',
      align: 'left',
      gridTrack: 'minmax(200px, 1fr)',
      renderCell: (logicFunction) => (
        <CoreObjectNameCell
          name={logicFunction.name}
          avatarColorSeed={logicFunction.id}
          avatarShape="square"
          Icon={IconBrandTypescript}
        />
      ),
    },
    {
      fieldName: 'workflowActionTriggerSettings',
      fieldLabel: msg`Triggers`,
      FieldIcon: IconBolt,
      align: 'left',
      gridTrack: '240px',
      renderCell: (logicFunction) => (
        <CoreLogicFunctionTriggersCell logicFunction={logicFunction} />
      ),
    },
    {
      fieldName: 'applicationName',
      fieldLabel: msg`App`,
      FieldIcon: IconApps,
      fieldType: 'string',
      align: 'left',
      gridTrack: '180px',
      renderCell: (logicFunction) => (
        <AppChip applicationId={logicFunction.applicationId} />
      ),
    },
    {
      fieldName: 'updatedAt',
      fieldLabel: msg`Last update`,
      FieldIcon: IconCalendarTime,
      fieldType: 'string',
      align: 'left',
      gridTrack: '150px',
      renderCell: (logicFunction) => (
        <DateTimeDisplay
          value={logicFunction.updatedAt}
          dateFieldSettings={{ displayFormat: FieldDateDisplayFormat.RELATIVE }}
        />
      ),
    },
  ];
