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
  countAfter,
}: {
  record: PaginatedRecord;
  previous: RecordPosition | null;
  countBefore?: number;
  countAfter?: number;
}): RecordPosition | null => {
  const cached =
    previous?.objectRecordId === record.objectRecordId &&
    previous.objectNameSingular === record.objectNameSingular
      ? previous
      : null;

  if (!isDefined(countBefore) || !isDefined(countAfter)) {
    return cached;
  }

  const totalCount = countBefore + 1 + countAfter;
  if (cached?.rankInView === countBefore && cached.totalCount === totalCount) {
    return cached;
  }

  return { ...record, rankInView: countBefore, totalCount };
};
