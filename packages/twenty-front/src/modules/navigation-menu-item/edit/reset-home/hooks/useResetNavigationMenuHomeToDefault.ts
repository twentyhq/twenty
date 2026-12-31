import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { useMutation } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { useStore } from 'jotai';
import { CrudOperationType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { objectColorsDraftState } from '@/layout-customization/states/objectColorsDraftState';
import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { isLayoutCustomizationSavingState } from '@/layout-customization/states/isLayoutCustomizationSavingState';
import { useMetadataErrorHandler } from '@/metadata-error-handler/hooks/useMetadataErrorHandler';
import { useUpdateMetadataStoreDraft } from '@/metadata-store/hooks/useUpdateMetadataStoreDraft';
import { navigationMenuItemsDraftState } from '@/navigation-menu-item/common/states/navigationMenuItemsDraftState';
import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { navigationMenuItemsWithHiddenSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsWithHiddenSelector';
import { filterWorkspaceNavigationMenuItems } from '@/navigation-menu-item/common/utils/filterWorkspaceNavigationMenuItems';
import { ResetNavigationMenuHomeToDefaultDocument } from '~/generated-metadata/graphql';

export const useResetNavigationMenuHomeToDefault = () => {
  const [resetNavigationMenuHomeToDefaultMutation] = useMutation(
    ResetNavigationMenuHomeToDefaultDocument,
  );
  const { replaceDraft, applyChanges } = useUpdateMetadataStoreDraft();
  const { handleMetadataError } = useMetadataErrorHandler();
  const { enqueueToast } = useToast();
  const store = useStore();

  const resetNavigationMenuHomeToDefault = async () => {
    store.set(isLayoutCustomizationSavingState.atom, true);
    try {
      const result = await resetNavigationMenuHomeToDefaultMutation();
      const workspaceNavigationMenuItems =
        result.data?.resetNavigationMenuHomeToDefault;

      if (!isDefined(workspaceNavigationMenuItems)) {
        return;
      }

      const userNavigationMenuItems = store
        .get(navigationMenuItemsWithHiddenSelector.atom)
        .filter((item) => isDefined(item.userWorkspaceId));

      store.set(objectColorsDraftState.atom, {});
      replaceDraft('navigationMenuItems', [
        ...userNavigationMenuItems,
        ...workspaceNavigationMenuItems,
      ]);
      applyChanges();

      if (!store.get(isNavigationCustomizationEnabledSelector.atom)) {
        return;
      }

      const syncDraftWithStore = () => {
        const draft = filterWorkspaceNavigationMenuItems(
          store.get(navigationMenuItemsSelector.atom),
        );

        store.set(navigationMenuItemsDraftState.atom, draft);

        return draft;
      };

      let lastSyncedDraft = syncDraftWithStore();

      const stopFollowingStore = () => {
        stopFollowingStoreChanges();
        stopFollowingEditModeExit();
      };

      const stopFollowingStoreChanges = store.sub(
        navigationMenuItemsSelector.atom,
        () => {
          if (
            store.get(navigationMenuItemsDraftState.atom) !== lastSyncedDraft
          ) {
            stopFollowingStore();

            return;
          }

          lastSyncedDraft = syncDraftWithStore();
        },
      );

      const stopFollowingEditModeExit = store.sub(
        isNavigationCustomizationEnabledSelector.atom,
        stopFollowingStore,
      );
    } catch (error) {
      if (CombinedGraphQLErrors.is(error)) {
        handleMetadataError(error, {
          primaryMetadataName: 'navigationMenuItem',
          operationType: CrudOperationType.UPDATE,
        });
      } else {
        enqueueToast({ status: 'error', children: t`An error occurred.` });
      }
    } finally {
      store.set(isLayoutCustomizationSavingState.atom, false);
    }
  };

  return { resetNavigationMenuHomeToDefault };
};
