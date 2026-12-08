import { isDefined } from 'twenty-shared/utils';

import { aiChatAccessibleChannelsSelector } from '@/ai-chat/threads/states/selectors/aiChatAccessibleChannelsSelector';
import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { type InboxSummaryViewIds } from '@/inbox/types/InboxSummaryViewIds';
import { computeInboxSummaryViewIds } from '@/inbox/utils/computeInboxSummaryViewIds';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const inboxSummaryViewIdsSelector =
  createAtomSelector<InboxSummaryViewIds>({
    key: 'inboxSummaryViewIdsSelector',
    get: ({ get }) => {
      const inboxThreadObjectMetadataItem = get(
        aiChatThreadObjectMetadataItemSelector,
      );

      if (!isDefined(inboxThreadObjectMetadataItem)) {
        return { personal: {}, byChannelId: {} };
      }

      return computeInboxSummaryViewIds({
        views: get(viewsFromObjectMetadataItemFamilySelector, {
          objectMetadataItemId: inboxThreadObjectMetadataItem.id,
        }),
        channelFieldMetadataId: inboxThreadObjectMetadataItem.fields.find(
          ({ name }) => name === 'channelId',
        )?.id,
        accessibleChannelIds: get(aiChatAccessibleChannelsSelector).map(
          ({ id }) => id,
        ),
      });
    },
    areEqual: isDeeplyEqual,
  });
