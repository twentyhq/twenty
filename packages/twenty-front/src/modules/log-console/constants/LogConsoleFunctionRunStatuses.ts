import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type ThemeColor } from 'twenty-ui/theme';

import { type LogConsoleSeverity } from '@/log-console/types/LogConsoleSeverity';

export const LOG_CONSOLE_FUNCTION_RUN_STATUSES: Partial<
  Record<
    string,
    {
      label: MessageDescriptor;
      color: ThemeColor;
      severity?: LogConsoleSeverity;
    }
  >
> = {
  SUCCESS: { label: msg`Success`, color: 'green' },
  ERROR: { label: msg`Error`, color: 'red', severity: 'error' },
  IDLE: { label: msg`Idle`, color: 'gray' },
};
