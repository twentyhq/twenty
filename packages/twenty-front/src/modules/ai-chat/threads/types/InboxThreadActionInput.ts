import { type RecordGqlOperationFilter } from 'twenty-shared/types';

export type InboxThreadActionInput =
  | { threadIds: [string]; filter?: never }
  | {
      threadIds: string[];
      filter: RecordGqlOperationFilter;
      isSelectAll?: boolean;
    };
