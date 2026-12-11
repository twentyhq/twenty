import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { INBOX_THREAD_VIEW_SORT_DEFINITION } from 'src/engine/workspace-manager/twenty-standard-application/constants/inbox-thread-view-sort-definition.constant';
import { type AllStandardObjectViewName } from 'src/engine/workspace-manager/twenty-standard-application/types/all-standard-object-view-name.type';
import {
  createStandardViewSortFlatMetadata,
  type CreateStandardViewSortArgs,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/view-sort/create-standard-view-sort-flat-metadata.util';

const INBOX_THREAD_VIEW_NAMES = Object.keys(
  STANDARD_OBJECTS.agentChatThread.views,
) as AllStandardObjectViewName<'agentChatThread'>[];

export const computeStandardAgentChatThreadViewSorts = (
  args: Omit<CreateStandardViewSortArgs<'agentChatThread'>, 'context'>,
): Record<string, FlatViewSort> =>
  Object.fromEntries(
    INBOX_THREAD_VIEW_NAMES.map((viewName) => [
      `${viewName}LastActivityAtDescending`,
      createStandardViewSortFlatMetadata({
        ...args,
        objectName: 'agentChatThread',
        context: {
          viewName,
          viewSortName: 'lastActivityAtDescending',
          ...INBOX_THREAD_VIEW_SORT_DEFINITION,
        },
      }),
    ]),
  );
