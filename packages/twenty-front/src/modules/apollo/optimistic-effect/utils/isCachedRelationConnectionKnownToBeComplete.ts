import {
  GROUP_BY_MAX_RECORDS_FROM_RELATION,
  QUERY_MAX_RECORDS_FROM_RELATION,
} from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type RecordGqlRefConnection } from '@/object-record/cache/types/RecordGqlRefConnection';

export const isCachedRelationConnectionKnownToBeComplete = ({
  edges,
  pageInfo,
  totalCount,
}: RecordGqlRefConnection) => {
  if (pageInfo?.hasNextPage === true) {
    return false;
  }

  if (isDefined(totalCount)) {
    return edges.length >= totalCount;
  }

  return (
    edges.length < QUERY_MAX_RECORDS_FROM_RELATION &&
    edges.length !== GROUP_BY_MAX_RECORDS_FROM_RELATION
  );
};
