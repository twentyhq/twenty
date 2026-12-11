import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { typedObjectEntries } from 'twenty-shared/utils';

import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { INBOX_THREAD_VIEW_SORT_DEFINITION } from 'src/engine/workspace-manager/twenty-standard-application/constants/inbox-thread-view-sort-definition.constant';
import {
  createStandardViewSortFlatMetadata,
  type CreateStandardViewSortArgs,
} from 'src/engine/workspace-manager/twenty-standard-application/utils/view-sort/create-standard-view-sort-flat-metadata.util';

export const computeStandardAgentChatThreadViewSorts = (
  args: Omit<CreateStandardViewSortArgs<'agentChatThread'>, 'context'>,
): Record<string, FlatViewSort> =>
  Object.fromEntries(
    typedObjectEntries(STANDARD_OBJECTS.agentChatThread.views).map(
      ([viewName]) => [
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
      ],
    ),
  );
