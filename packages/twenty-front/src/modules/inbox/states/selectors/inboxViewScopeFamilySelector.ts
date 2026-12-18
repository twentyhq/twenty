import { isDefined } from 'twenty-shared/utils';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { getInboxViewScope } from '@/inbox/utils/getInboxViewScope';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { type View } from '@/views/types/View';

export const inboxViewScopeFamilySelector = createAtomFamilySelector<
  ReturnType<typeof getInboxViewScope<View>>,
  { viewId: string | null; defaultChannelId?: string }
>({
  key: 'inboxViewScopeFamilySelector',
  get:
    ({ viewId, defaultChannelId }) =>
    ({ get }) => {
      const objectMetadataItem = get(aiChatThreadObjectMetadataItemSelector);
      if (!isDefined(objectMetadataItem)) {
        return;
      }

      return getInboxViewScope({
        views: get(viewsFromObjectMetadataItemFamilySelector, {
          objectMetadataItemId: objectMetadataItem.id,
        }),
        channels: get(aiChatChannelsState),
        viewId,
        defaultChannelId,
        channelFieldId: objectMetadataItem.fields.find(
          (field) => field.name === 'channelId',
        )?.id,
      });
    },
});
