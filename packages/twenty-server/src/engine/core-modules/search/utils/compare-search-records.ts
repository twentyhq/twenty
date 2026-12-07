import { STANDARD_OBJECTS_RANKED_LAST } from 'src/engine/core-modules/search/constants/standard-objects-by-priority-rank';
import { type SearchRecordDTO } from 'src/engine/core-modules/search/dtos/search-record.dto';

export type SearchRecordPosition = Pick<
  SearchRecordDTO,
  'objectNameSingular' | 'recordId' | 'tsRankCD' | 'tsRank'
>;

const compareStrings = (a: string, b: string) => {
  if (a === b) {
    return 0;
  }

  return a < b ? -1 : 1;
};

export const buildCompareSearchRecords =
  (objectPriorityRankByNameSingular: Map<string, number>) =>
  (a: SearchRecordPosition, b: SearchRecordPosition) => {
    const rankedLastDifference =
      Number(STANDARD_OBJECTS_RANKED_LAST.has(a.objectNameSingular)) -
      Number(STANDARD_OBJECTS_RANKED_LAST.has(b.objectNameSingular));

    if (rankedLastDifference !== 0) {
      return rankedLastDifference;
    }

    if (a.tsRankCD !== b.tsRankCD) {
      return b.tsRankCD - a.tsRankCD;
    }

    if (a.tsRank !== b.tsRank) {
      return b.tsRank - a.tsRank;
    }

    const priorityRankDifference =
      (objectPriorityRankByNameSingular.get(b.objectNameSingular) ?? 0) -
      (objectPriorityRankByNameSingular.get(a.objectNameSingular) ?? 0);

    if (priorityRankDifference !== 0) {
      return priorityRankDifference;
    }

    return (
      compareStrings(a.objectNameSingular, b.objectNameSingular) ||
      compareStrings(a.recordId, b.recordId)
    );
  };
