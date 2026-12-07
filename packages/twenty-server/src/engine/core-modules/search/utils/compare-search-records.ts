import { OTHER_STANDARD_OBJECT_SEARCH_RANK } from 'src/engine/core-modules/search/constants/standard-objects-search-rank.constant';
import { type SearchRecordDTO } from 'src/engine/core-modules/search/dtos/search-record.dto';
import { type SearchObjectRank } from 'src/engine/core-modules/search/types/search-object-rank.type';

export type SearchRecordPosition = Pick<
  SearchRecordDTO,
  'objectNameSingular' | 'recordId'
> & { score: number };

const compareStrings = (a: string, b: string) => {
  if (a === b) {
    return 0;
  }

  return a < b ? -1 : 1;
};

export const buildCompareSearchRecords =
  (searchObjectRankByNameSingular: Map<string, SearchObjectRank>) =>
  (a: SearchRecordPosition, b: SearchRecordPosition) => {
    if (a.score !== b.score) {
      return b.score - a.score;
    }

    const aPriorityRank = (
      searchObjectRankByNameSingular.get(a.objectNameSingular) ??
      OTHER_STANDARD_OBJECT_SEARCH_RANK
    ).priorityRank;
    const bPriorityRank = (
      searchObjectRankByNameSingular.get(b.objectNameSingular) ??
      OTHER_STANDARD_OBJECT_SEARCH_RANK
    ).priorityRank;

    if (aPriorityRank !== bPriorityRank) {
      return bPriorityRank - aPriorityRank;
    }

    return (
      compareStrings(a.objectNameSingular, b.objectNameSingular) ||
      compareStrings(a.recordId, b.recordId)
    );
  };
