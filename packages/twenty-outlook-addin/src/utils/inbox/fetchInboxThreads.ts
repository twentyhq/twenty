import { computeAgentChatThreadPresetFilterGqlFilter } from 'twenty-shared/ai';

import { type InboxFilter } from '../../types/InboxFilter';
import { type InboxThreadsPage } from '../../types/InboxThreadsPage';
import { queryChatThreads } from './queryChatThreads';

// Same filters as Twenty's Inbox list
export const fetchInboxThreads = ({
  filter,
  after,
}: {
  filter: InboxFilter;
  after?: string | null;
}): Promise<InboxThreadsPage> =>
  queryChatThreads({
    getFilter: (workspaceMemberId) =>
      computeAgentChatThreadPresetFilterGqlFilter({
        presetFilter: filter,
        workspaceMemberId,
      }),
    after,
  });
