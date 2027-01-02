import { msg } from '@lingui/core/macro';
import { IconShare, IconStatusChange, IconTextSize } from 'twenty-ui/icon';

import { CoreWorkflowNameCell } from '@/object-core/workflows/components/CoreWorkflowNameCell';
import { CoreWorkflowStatusesCell } from '@/object-core/workflows/components/CoreWorkflowStatusesCell';
import { CoreWorkflowVisibilityCell } from '@/object-core/workflows/components/CoreWorkflowVisibilityCell';
import { CORE_OBJECT_RUN_COLUMNS } from '@/object-core/constants/CoreObjectRunColumns';
import { CORE_OBJECT_UPDATED_AT_COLUMN } from '@/object-core/constants/CoreObjectUpdatedAtColumn';
import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';
import { type CoreWorkflowTableRow } from '@/object-core/workflows/types/CoreWorkflowTableRow';

export const WORKFLOW_CORE_TABLE_COLUMNS: CoreObjectTableColumn<CoreWorkflowTableRow>[] =
  [
    {
      fieldName: 'name',
      fieldLabel: msg`Name`,
      FieldIcon: IconTextSize,
      fieldType: 'string',
      align: 'left',
      gridTrack: 'minmax(200px, 1fr)',
      renderCell: (workflow) => (
        <CoreWorkflowNameCell name={workflow.name} workflowId={workflow.id} />
      ),
    },
    {
      fieldName: 'statuses',
      fieldLabel: msg`Statuses`,
      FieldIcon: IconStatusChange,
      align: 'left',
      gridTrack: '160px',
      renderCell: (workflow) => (
        <CoreWorkflowStatusesCell statuses={workflow.statuses} />
      ),
    },
    ...CORE_OBJECT_RUN_COLUMNS,
    {
      fieldName: 'isPrivate',
      fieldLabel: msg`Visibility`,
      FieldIcon: IconShare,
      align: 'left',
      gridTrack: '120px',
      renderCell: (workflow) => (
        <CoreWorkflowVisibilityCell isPrivate={workflow.isPrivate} />
      ),
    },
    CORE_OBJECT_UPDATED_AT_COLUMN,
  ];
