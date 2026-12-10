import { isDefined } from 'twenty-shared/utils';

type PaginatedRecord = {
  objectNameSingular: string;
  objectRecordId: string;
};

type RecordPosition = PaginatedRecord & {
  rankInView: number;
  totalCount: number;
};

export const getRecordPositionInView = ({
  record,
  previous,
  countBefore,
  totalCount,
}: {
  record: PaginatedRecord;
  previous: RecordPosition | null;
  countBefore?: number;
  totalCount?: number;
}): RecordPosition | null => {
  const hasCachedPositionForRecord =
    previous?.objectRecordId === record.objectRecordId &&
    previous.objectNameSingular === record.objectNameSingular;
  const cached = hasCachedPositionForRecord ? previous : null;

  if (!isDefined(countBefore) || !isDefined(totalCount)) {
    return cached;
  }

  if (countBefore >= totalCount) {
    return null;
  }
  if (cached?.rankInView === countBefore && cached.totalCount === totalCount) {
    return cached;
  }

  return { ...record, rankInView: countBefore, totalCount };
};
