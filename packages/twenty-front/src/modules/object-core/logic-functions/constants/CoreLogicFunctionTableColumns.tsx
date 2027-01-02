import { msg } from '@lingui/core/macro';
import {
  IconApps,
  IconBolt,
  IconBrandTypescript,
  IconTextSize,
} from 'twenty-ui/icon';

import { AppChip } from '@/applications/components/AppChip';
import { CoreObjectNameCell } from '@/object-core/components/cells/CoreObjectNameCell';
import { CoreLogicFunctionTriggersCell } from '@/object-core/logic-functions/components/CoreLogicFunctionTriggersCell';
import { type CoreLogicFunctionTableRow } from '@/object-core/logic-functions/types/CoreLogicFunctionTableRow';
import { CORE_OBJECT_UPDATED_AT_COLUMN } from '@/object-core/constants/CoreObjectUpdatedAtColumn';
import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';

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
      fieldName: 'triggerTypes',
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
    CORE_OBJECT_UPDATED_AT_COLUMN,
  ];
