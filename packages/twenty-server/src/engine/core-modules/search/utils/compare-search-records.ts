import { type SearchRecordDTO } from 'src/engine/core-modules/search/dtos/search-record.dto';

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

export const compareSearchRecords = (
  a: SearchRecordPosition,
  b: SearchRecordPosition,
) => {
  if (a.score !== b.score) {
    return b.score - a.score;
  }

  return (
    compareStrings(a.objectNameSingular, b.objectNameSingular) ||
    compareStrings(a.recordId, b.recordId)
  );
};
