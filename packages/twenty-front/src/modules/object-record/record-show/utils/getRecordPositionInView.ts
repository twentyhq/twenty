import { isDefined } from 'twenty-shared/utils';

export const getRecordPositionInView = ({
  countBefore,
  countAfter,
}: {
  countBefore?: number;
  countAfter?: number;
}) => ({
  rankInView: countBefore ?? -1,
  totalCount:
    isDefined(countBefore) && isDefined(countAfter)
      ? countBefore + 1 + countAfter
      : 0,
});
