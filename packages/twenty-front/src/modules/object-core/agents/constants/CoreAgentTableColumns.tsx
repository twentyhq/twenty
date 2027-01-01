import { msg } from '@lingui/core/macro';
import { IconCpu, IconTextSize } from 'twenty-ui/icon';

import { CoreAgentModelCell } from '@/object-core/agents/components/CoreAgentModelCell';
import { CoreAgentNameCell } from '@/object-core/agents/components/CoreAgentNameCell';
import { type CoreAgentTableRow } from '@/object-core/agents/types/CoreAgentTableRow';
import { CORE_OBJECT_RUN_COLUMNS } from '@/object-core/constants/CoreObjectRunColumns';
import { CORE_OBJECT_UPDATED_AT_COLUMN } from '@/object-core/constants/CoreObjectUpdatedAtColumn';
import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';

export const CORE_AGENT_TABLE_COLUMNS: CoreObjectTableColumn<CoreAgentTableRow>[] =
  [
    {
      fieldName: 'label',
      fieldLabel: msg`Name`,
      FieldIcon: IconTextSize,
      fieldType: 'string',
      align: 'left',
      gridTrack: 'minmax(200px, 1fr)',
      renderCell: (agent) => <CoreAgentNameCell agent={agent} />,
    },
    {
      fieldName: 'modelId',
      fieldLabel: msg`Model`,
      FieldIcon: IconCpu,
      align: 'left',
      gridTrack: '200px',
      renderCell: (agent) => <CoreAgentModelCell modelId={agent.modelId} />,
    },
    ...CORE_OBJECT_RUN_COLUMNS,
    CORE_OBJECT_UPDATED_AT_COLUMN,
  ];
