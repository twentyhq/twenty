import { type LabelIdentifierValues } from 'src/engine/core-modules/search/types/label-identifier-values.type';

export type SearchRanks = {
  tsRankCD: number;
  tsRank: number;
};

export type SearchCursor = {
  lastRanks: SearchRanks;
  lastObjectNameSingular: string;
  lastRecordId: string;
  lastLabelIdentifierValues?: LabelIdentifierValues;
};
