import { ContextStorePageType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { getSingleUuidFromViewFilters } from '@/views/utils/getSingleUuidFromViewFilters';

export const activeInboxViewSelector = createAtomSelector({
  key: 'activeInboxViewSelector',
  get: ({ get }) => {
    const instance = { instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID };
    const viewId = get(contextStoreCurrentViewIdComponentState, instance);

    if (
      !isDefined(viewId) ||
      get(contextStoreCurrentPageTypeComponentState, instance) !==
        ContextStorePageType.Index
    ) {
      return;
    }

    const inboxThreadMetadata = get(aiChatThreadObjectMetadataItemSelector);
    const view = get(viewFromViewIdFamilySelector, { viewId });

    if (
      !isDefined(inboxThreadMetadata) ||
      view?.objectMetadataId !== inboxThreadMetadata.id
    ) {
      return;
    }

    const channelField = inboxThreadMetadata.fields.find(
      (field) => field.name === 'channelId',
    );

    if (!isDefined(channelField)) {
      return;
    }

    return {
      channelId: getSingleUuidFromViewFilters({
        view,
        fieldMetadataId: channelField.id,
      }),
    };
  },
});
