import { ContextStorePageType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { inboxViewScopeFamilySelector } from '@/inbox/states/selectors/inboxViewScopeFamilySelector';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';

export const activeInboxViewScopeComponentSelector =
  createAtomComponentSelector({
    key: 'activeInboxViewScopeComponentSelector',
    componentInstanceContext: ContextStoreComponentInstanceContext,
    get:
      (instance) =>
      ({ get }) => {
        const pageType = get(
          contextStoreCurrentPageTypeComponentState,
          instance,
        );
        const viewId = get(contextStoreCurrentViewIdComponentState, instance);
        const currentObjectMetadataItemId = get(
          contextStoreCurrentObjectMetadataItemIdComponentState,
          instance,
        );

        if (
          pageType !== ContextStorePageType.Index ||
          !isDefined(viewId) ||
          currentObjectMetadataItemId !==
            get(aiChatThreadObjectMetadataItemSelector)?.id
        ) {
          return;
        }

        return get(inboxViewScopeFamilySelector, { viewId });
      },
  });
