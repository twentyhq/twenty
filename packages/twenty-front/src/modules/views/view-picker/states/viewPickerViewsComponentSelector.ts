import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { aiChatAccessibleChannelsSelector } from '@/ai-chat/threads/states/selectors/aiChatAccessibleChannelsSelector';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { filterInboxViewsByChannel } from '@/inbox/utils/filterInboxViewsByChannel';
import { objectMetadataItemsByIdMapSelector } from '@/object-metadata/states/objectMetadataItemsByIdMapSelector';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { type View } from '@/views/types/View';
import { computeViewPickerVisibleViews } from '@/views/view-picker/utils/computeViewPickerVisibleViews';

export const viewPickerViewsComponentSelector = createAtomComponentSelector<{
  currentView: View | undefined;
  views: View[];
  visibleViews: View[];
}>({
  key: 'viewPickerViewsComponentSelector',
  componentInstanceContext: ContextStoreComponentInstanceContext,
  get:
    (instance) =>
    ({ get }) => {
      const objectMetadataItem = get(objectMetadataItemsByIdMapSelector).get(
        get(contextStoreCurrentObjectMetadataItemIdComponentState, instance) ??
          '',
      );

      if (!isDefined(objectMetadataItem)) {
        return { currentView: undefined, views: [], visibleViews: [] };
      }

      const currentViewId = get(
        contextStoreCurrentViewIdComponentState,
        instance,
      );
      const views = get(viewsFromObjectMetadataItemFamilySelector, {
        objectMetadataItemId: objectMetadataItem.id,
      });
      const isInboxThread =
        objectMetadataItem.nameSingular ===
        StandardObjectNameSingular.InboxThread;
      const visibleViews = computeViewPickerVisibleViews({
        currentViewId,
        views: isInboxThread
          ? filterInboxViewsByChannel({
              views,
              currentViewId,
              accessibleChannels: get(aiChatAccessibleChannelsSelector),
              channelFieldMetadataId: objectMetadataItem.fields.find(
                (field) => field.name === 'channelId',
              )?.id,
            })
          : views,
      });

      return {
        currentView: visibleViews.find((view) => view.id === currentViewId),
        views: isInboxThread ? visibleViews : views,
        visibleViews,
      };
    },
});
