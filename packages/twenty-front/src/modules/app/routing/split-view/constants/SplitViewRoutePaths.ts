import { AppPath } from 'twenty-shared/types';

export const SPLIT_VIEW_ROUTE_PATHS = {
  list: `${AppPath.RecordIndexPage}/split/*`,
  record: `${AppPath.RecordShowPage}/split/*`,
} as const;
