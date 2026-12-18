import { isDefined } from 'twenty-shared/utils';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { getInboxViewScope } from '@/inbox/utils/getInboxViewScope';
import { areMetadataItemRelationsFullyLoadedFamilySelector } from '@/metadata-store/states/areMetadataItemRelationsFullyLoadedFamilySelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';

export const inboxViewScopeFamilySelector = createAtomFamilySelector<
  ReturnType<typeof getInboxViewScope>,
  { viewId?: string | null; defaultChannelId?: string }
>({
  key: 'inboxViewScopeFamilySelector',
  get:
    ({ viewId, defaultChannelId }) =>
    ({ get }) => {
      const inboxThreadMetadata = get(aiChatThreadObjectMetadataItemSelector);

      if (!isDefined(inboxThreadMetadata)) {
        return;
      }

      const areInboxViewsFullyLoaded = get(
        areMetadataItemRelationsFullyLoadedFamilySelector,
        {
          metadataEntityKey: 'objectMetadataItems',
          id: inboxThreadMetadata.id,
        },
      );

      if (!areInboxViewsFullyLoaded) {
        return;
      }

      return getInboxViewScope({
        views: get(viewsFromObjectMetadataItemFamilySelector, {
          objectMetadataItemId: inboxThreadMetadata.id,
        }),
        channels: get(aiChatChannelsState),
        viewId,
        defaultChannelId,
        channelFieldId: inboxThreadMetadata.fields.find(
          (field) => field.name === 'channelId',
        )?.id,
      });
    },
});
