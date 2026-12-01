import { type InboxThread } from './InboxThread';

export type InboxThreadsPage = {
  threads: InboxThread[];
  endCursor: string | null;
  hasNextPage: boolean;
};
