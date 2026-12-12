import { type ObjectRecord } from 'twenty-shared/types';

export type FindRecordsResult = {
  records: ObjectRecord[];
  count: number;
  hasNextPage: boolean;
};
