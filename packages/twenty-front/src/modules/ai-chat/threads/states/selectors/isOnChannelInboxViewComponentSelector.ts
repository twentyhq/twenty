import { isChannelInboxViewPresetFilter } from '@/ai-chat/threads/utils/isChannelInboxViewPresetFilter';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { ContextStorePageType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const isOnChannelInboxViewComponentSelector =
  createAtomComponentSelector<boolean>({
    key: 'isOnChannelInboxViewComponentSelector',
    componentInstanceContext: ContextStoreComponentInstanceContext,
    get:
      ({ instanceId }) =>
      ({ get }) => {
        const pageType = get(contextStoreCurrentPageTypeComponentState, {
          instanceId,
        });
        const viewId = get(contextStoreCurrentViewIdComponentState, {
          instanceId,
        });

        if (pageType !== ContextStorePageType.Index || !isDefined(viewId)) {
          return false;
        }

        return isChannelInboxViewPresetFilter(
          get(viewFromViewIdFamilySelector, { viewId })?.presetFilter,
        );
      },
  });
