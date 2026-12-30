import { isNumber } from '@sniptt/guards';

import { type EventLogRecord } from '~/generated-metadata/graphql';
import { formatDuration } from '~/utils/format/formatDuration';

export const getLogConsoleFunctionRunDuration = (entry: EventLogRecord) =>
  isNumber(entry.properties?.duration)
    ? formatDuration(entry.properties.duration)
    : undefined;
