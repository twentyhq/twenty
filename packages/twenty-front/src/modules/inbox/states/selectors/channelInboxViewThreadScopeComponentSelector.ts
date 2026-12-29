import { type InboxThreadStatus } from 'twenty-shared/ai';
import { ContextStorePageType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { INBOX_THREAD_SCOPE_BY_CHANNEL_VIEW_PRESET_FILTER } from '@/inbox/constants/InboxThreadScopeByChannelViewPresetFilter';
import { createAtomComponentSelector } from '@/ui/utilities/state/jotai/utils/createAtomComponentSelector';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';

export const channelInboxViewThreadScopeComponentSelector =
  createAtomComponentSelector<InboxThreadStatus['scope'] | null>({
    key: 'channelInboxViewThreadScopeComponentSelector',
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
          return null;
        }

        const presetFilter = get(viewFromViewIdFamilySelector, {
          viewId,
        })?.presetFilter;

        if (!isDefined(presetFilter)) {
          return null;
        }

        return (
          INBOX_THREAD_SCOPE_BY_CHANNEL_VIEW_PRESET_FILTER[presetFilter] ?? null
        );
      },
  });
