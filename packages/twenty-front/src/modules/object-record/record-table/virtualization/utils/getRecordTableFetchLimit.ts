import { QUERY_DEFAULT_LIMIT_RECORDS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

export const getRecordTableFetchLimit = ({
  recordLimit,
  pageSize = QUERY_DEFAULT_LIMIT_RECORDS,
  offset = 0,
}: {
  recordLimit?: number;
  pageSize?: number;
  offset?: number;
}) =>
  isDefined(recordLimit)
    ? Math.max(0, Math.min(pageSize, recordLimit - offset))
    : pageSize;
