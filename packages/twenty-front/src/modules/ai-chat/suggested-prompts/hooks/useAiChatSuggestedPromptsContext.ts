import { useContext } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatSuggestedPromptsContext } from '@/ai-chat/suggested-prompts/types/AiChatSuggestedPromptsContext';
import { getAiChatBrowsingContextType } from '@/ai-chat/utils/getAiChatBrowsingContextType';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getAiChatContextStoreInstanceId } from '@/ai-chat/utils/getAiChatContextStoreInstanceId';
import { getAiChatPagePanePosition } from '@/ai-chat/utils/getAiChatPagePanePosition';
import { contextStoreCurrentNativePageKeyComponentState } from '@/context-store/states/contextStoreCurrentNativePageKeyComponentState';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewTypeComponentState } from '@/context-store/states/contextStoreCurrentViewTypeComponentState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useAiChatSuggestedPromptsContext =
  (): AiChatSuggestedPromptsContext | null => {
    const pane = useContext(PaneContext);
    const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState);
    const isSplitViewOpen = useAtomStateValue(isSplitViewOpenSelector);
    const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
    const sidePanelNavigationStack = useAtomStateValue(
      sidePanelNavigationStackState,
    );

    const contextStoreInstanceId = getAiChatContextStoreInstanceId({
      aiChatPagePanePosition: getAiChatPagePanePosition({
        pane,
        newAiChatThreadId,
      }),
      isSplitViewOpen,
      isSidePanelOpened,
      currentSidePanelPageId: sidePanelNavigationStack.at(-1)?.pageId,
    });

    const contextStoreCurrentPageType = useAtomComponentStateValue(
      contextStoreCurrentPageTypeComponentState,
      contextStoreInstanceId,
    );
    const contextStoreCurrentViewType = useAtomComponentStateValue(
      contextStoreCurrentViewTypeComponentState,
      contextStoreInstanceId,
    );
    const contextStoreCurrentObjectMetadataItemId = useAtomComponentStateValue(
      contextStoreCurrentObjectMetadataItemIdComponentState,
      contextStoreInstanceId,
    );

    const contextStoreCurrentNativePageKey = useAtomComponentStateValue(
      contextStoreCurrentNativePageKeyComponentState,
      contextStoreInstanceId,
    );

    const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

    const objectMetadataItem = objectMetadataItems.find(
      (item) => item.id === contextStoreCurrentObjectMetadataItemId,
    );

    const browsingContextType = getAiChatBrowsingContextType({
      pageType: contextStoreCurrentPageType,
      viewType: contextStoreCurrentViewType,
    });

    if (
      contextStoreCurrentNativePageKey === 'workflows' &&
      isDefined(browsingContextType)
    ) {
      return {
        browsingContextType,
        objectNameSingular: 'workflow',
      };
    }

    if (
      !isDefined(objectMetadataItem) ||
      !isDefined(browsingContextType) ||
      objectMetadataItem.nameSingular === StandardObjectNameSingular.InboxThread
    ) {
      return null;
    }

    return {
      browsingContextType,
      objectNameSingular: objectMetadataItem.nameSingular,
    };
  };
