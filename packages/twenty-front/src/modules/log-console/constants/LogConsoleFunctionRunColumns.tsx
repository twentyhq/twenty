import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import { Status } from 'twenty-ui/primitives/data-display';

import { LOG_CONSOLE_FUNCTION_RUN_STATUSES } from '@/log-console/constants/LogConsoleFunctionRunStatuses';
import { LOG_CONSOLE_TIME_COLUMN } from '@/log-console/constants/LogConsoleTimeColumn';
import { type LogConsoleColumn } from '@/log-console/types/LogConsoleColumn';
import { getLogConsoleFunctionRunDuration } from '@/log-console/utils/getLogConsoleFunctionRunDuration';
import { SettingsTableTagCell } from '@/settings/components/SettingsTableTagCell';
import { SettingsTableTextCell } from '@/settings/components/SettingsTableTextCell';

export const LOG_CONSOLE_FUNCTION_RUN_COLUMNS: LogConsoleColumn[] = [
  LOG_CONSOLE_TIME_COLUMN,
  {
    id: 'function',
    label: msg`Function`,
    gridTrack: 'minmax(160px, 1fr)',
    renderCell: (entry) => (
      <SettingsTableTextCell text={entry.properties?.functionName} />
    ),
  },
  {
    id: 'status',
    label: msg`Status`,
    gridTrack: '120px',
    renderCell: (entry) => {
      const status =
        LOG_CONSOLE_FUNCTION_RUN_STATUSES[entry.properties?.status];

      return (
        <SettingsTableTagCell>
          {isDefined(status) && (
            <Status color={status.color}>{t(status.label)}</Status>
          )}
        </SettingsTableTagCell>
      );
    },
  },
  {
    id: 'duration',
    label: msg`Duration`,
    gridTrack: '120px',
    renderCell: (entry) => (
      <SettingsTableTextCell text={getLogConsoleFunctionRunDuration(entry)} />
    ),
  },
  {
    id: 'error',
    label: msg`Error`,
    gridTrack: 'minmax(160px, 1fr)',
    renderCell: (entry) => (
      <SettingsTableTextCell text={entry.properties?.errorType ?? '—'} />
    ),
  },
];
