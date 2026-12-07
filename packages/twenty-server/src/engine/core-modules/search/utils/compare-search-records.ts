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
    const priorityRankDifference =
      (objectPriorityRankByNameSingular.get(b.objectNameSingular) ?? 0) -
      (objectPriorityRankByNameSingular.get(a.objectNameSingular) ?? 0);

    if (priorityRankDifference !== 0) {
      return priorityRankDifference;
    }

    if (a.tsRankCD !== b.tsRankCD) {
      return b.tsRankCD - a.tsRankCD;
    }

    if (a.tsRank !== b.tsRank) {
      return b.tsRank - a.tsRank;
    }

    return (
      compareStrings(a.objectNameSingular, b.objectNameSingular) ||
      compareStrings(a.recordId, b.recordId)
    );
  };
