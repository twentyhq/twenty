import { type InboxThread } from './InboxThread';

export type InboxThreadsPage<TThread extends InboxThread = InboxThread> = {
  threads: TThread[];
  endCursor: string | null;
  hasNextPage: boolean;
};
