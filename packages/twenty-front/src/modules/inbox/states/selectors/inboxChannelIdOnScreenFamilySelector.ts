import { isDefined } from 'twenty-shared/utils';

import { inboxRecordRouteObjectNamesSelector } from '@/ai-chat/states/selectors/inboxRecordRouteObjectNamesSelector';
import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { inboxSelectedChannelViewSelector } from '@/inbox/states/selectors/inboxSelectedChannelViewSelector';
import { getInboxViewChannelId } from '@/inbox/utils/getInboxViewChannelId';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';

export const inboxChannelIdOnScreenFamilySelector = createAtomFamilySelector<
  string | null,
  string
>({
  key: 'inboxChannelIdOnScreenFamilySelector',
  get:
    (contextStoreInstanceId) =>
    ({ get }) => {
      if (!isDefined(get(inboxRecordRouteObjectNamesSelector))) {
        return get(inboxSelectedChannelViewSelector)?.channelId ?? null;
      }

      const contextStoreCurrentViewId = get(
        contextStoreCurrentViewIdComponentState,
        { instanceId: contextStoreInstanceId },
      );
      const aiChatThreadObjectMetadataItem = get(
        aiChatThreadObjectMetadataItemSelector,
      );

      if (
        !isDefined(contextStoreCurrentViewId) ||
        !isDefined(aiChatThreadObjectMetadataItem)
      ) {
        return null;
      }

      return getInboxViewChannelId({
        view: get(viewFromViewIdFamilySelector, {
          viewId: contextStoreCurrentViewId,
        }),
        inboxThreadFields: aiChatThreadObjectMetadataItem.fields,
      });
    },
});
