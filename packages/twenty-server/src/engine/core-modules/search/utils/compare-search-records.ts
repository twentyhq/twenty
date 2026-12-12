import { OTHER_STANDARD_OBJECT_SEARCH_RANK } from 'src/engine/core-modules/search/constants/standard-objects-search-rank.constant';
import { type SearchRecordDTO } from 'src/engine/core-modules/search/dtos/search-record.dto';
import { type SearchObjectRank } from 'src/engine/core-modules/search/types/search-object-rank.type';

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
  (searchObjectRankByNameSingular: Map<string, SearchObjectRank>) =>
  (a: SearchRecordPosition, b: SearchRecordPosition) => {
    const aObjectRank =
      searchObjectRankByNameSingular.get(a.objectNameSingular) ??
      OTHER_STANDARD_OBJECT_SEARCH_RANK;
    const bObjectRank =
      searchObjectRankByNameSingular.get(b.objectNameSingular) ??
      OTHER_STANDARD_OBJECT_SEARCH_RANK;

    if (aObjectRank.groupRank !== bObjectRank.groupRank) {
      return bObjectRank.groupRank - aObjectRank.groupRank;
    }

    if (a.tsRankCD !== b.tsRankCD) {
      return b.tsRankCD - a.tsRankCD;
    }

    if (a.tsRank !== b.tsRank) {
      return b.tsRank - a.tsRank;
    }

    if (aObjectRank.priorityRank !== bObjectRank.priorityRank) {
      return bObjectRank.priorityRank - aObjectRank.priorityRank;
    }

    // Same-object ties stay in query order (label, then id); sort is stable.
    return compareStrings(a.objectNameSingular, b.objectNameSingular);
  };
