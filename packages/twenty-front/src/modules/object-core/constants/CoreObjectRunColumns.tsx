import { msg } from '@lingui/core/macro';
import { IconCalendarTime, IconSum, IconTerminal } from 'twenty-ui/icon';

import { CoreObjectRecentRunsCell } from '@/object-core/components/cells/CoreObjectRecentRunsCell';
import { CoreObjectRunCountCell } from '@/object-core/components/cells/CoreObjectRunCountCell';
import { type CoreObjectRecentRun } from '@/object-core/types/CoreObjectRecentRun';
import { type CoreObjectTableColumn } from '@/object-core/types/CoreObjectTableColumn';
import { FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { DateTimeDisplay } from '@/ui/field/display/components/DateTimeDisplay';

type CoreObjectRunFields = {
  recentRuns: CoreObjectRecentRun[] | null;
  lastRunAt: string | null;
  runCountLast14Days: number | null;
  isRunCountLowerBound?: boolean;
};

export const CORE_OBJECT_RUN_COLUMNS = [
  {
    fieldName: 'recentRuns',
    fieldLabel: msg`Recent runs`,
    FieldIcon: IconTerminal,
    align: 'left',
    gridTrack: '120px',
    renderCell: ({ recentRuns }) => (
      <CoreObjectRecentRunsCell recentRuns={recentRuns} />
    ),
  },
  {
    fieldName: 'lastRunAt',
    fieldLabel: msg`Last run`,
    FieldIcon: IconCalendarTime,
    align: 'left',
    gridTrack: '150px',
    renderCell: ({ lastRunAt }) => (
      <DateTimeDisplay
        value={lastRunAt}
        dateFieldSettings={{ displayFormat: FieldDateDisplayFormat.RELATIVE }}
      />
    ),
  },
  {
    fieldName: 'runCountLast14Days',
    fieldLabel: msg`Runs · 14d`,
    FieldIcon: IconSum,
    align: 'right',
    gridTrack: '100px',
    renderCell: ({ runCountLast14Days, isRunCountLowerBound = false }) => (
      <CoreObjectRunCountCell
        runCount={runCountLast14Days}
        isLowerBound={isRunCountLowerBound}
      />
    ),
  },
] satisfies CoreObjectTableColumn<CoreObjectRunFields>[];
