export type SearchRanks = {
  tsRankCD: number;
  tsRank: number;
};

export type SearchCursor = {
  lastRanks: SearchRanks;
  lastObjectNameSingular: string;
  lastRecordId: string;
};
