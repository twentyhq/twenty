import {
  GROUP_BY_MAX_RECORDS_FROM_RELATION,
  QUERY_MAX_RECORDS_FROM_RELATION,
} from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type RecordGqlRefConnection } from '@/object-record/cache/types/RecordGqlRefConnection';
import { type RecordGqlConnection } from '@/object-record/graphql/types/RecordGqlConnection';

export const isCachedRelationConnectionKnownToBeComplete = ({
  edges,
  pageInfo,
  totalCount,
}: Pick<RecordGqlRefConnection, 'edges'> &
  Pick<RecordGqlConnection, 'pageInfo' | 'totalCount'>) => {
  if (pageInfo?.hasNextPage) {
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
