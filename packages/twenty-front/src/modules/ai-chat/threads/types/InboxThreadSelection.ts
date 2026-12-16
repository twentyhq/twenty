import { type RecordGqlOperationFilter } from 'twenty-shared/types';

export type InboxThreadSelection =
  | { threadIds: string[] }
  | {
      filter: RecordGqlOperationFilter;
      recordIndexId: string;
      loadedThreadIds: string[];
    };
