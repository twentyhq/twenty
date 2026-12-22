import { useStore } from 'jotai';
import { useCallback } from 'react';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { getSidePanelCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getSidePanelCommandMenuDropdownIdFromCommandMenuId';
import { computeRecordShowComponentInstanceId } from '@/object-record/record-show/utils/computeRecordShowComponentInstanceId';
import { getRecordPageTabListInstanceId } from '@/page-layout/utils/getRecordPageTabListInstanceId';
import { setRecordPageActiveTabId } from '@/page-layout/utils/setRecordPageActiveTabId';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { getPathWithoutSidePanel } from '@/side-panel/routing/utils/getPathWithoutSidePanel';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useComponentInstanceStateContext } from '@/ui/utilities/state/component-state/hooks/useComponentInstanceStateContext';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

type NavigateToRecordPageParams = {
  objectNameSingular: string;
  recordId: string;
};

export const useNavigateToRecordPageFromSidePanel = () => {
  const store = useStore();
  const navigateApp = useNavigateApp();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const { closeDropdown } = useCloseDropdown();
  const workspaceSurface = useWorkspaceSurface();

  const sidePanelPageInstanceId = useComponentInstanceStateContext(
    SidePanelPageComponentInstanceContext,
  )?.instanceId;

  const navigateToRecordPage = useCallback(
    ({ objectNameSingular, recordId }: NavigateToRecordPageParams) => {
      const currentRoutedLocation = store
        .get(sidePanelNavigationStackState.atom)
        .at(-1)?.routedLocation;
      const recordPath = getAppPath(AppPath.RecordShowPage, {
        objectNameSingular,
        objectRecordId: recordId,
      });
      const expandedRoutedLocation =
        currentRoutedLocation?.pathname === recordPath
          ? currentRoutedLocation
          : undefined;

      const fallbackTabId =
        objectNameSingular === StandardObjectNameSingular.Note ||
        objectNameSingular === StandardObjectNameSingular.Task
          ? 'richText'
          : 'timeline';

      const sidePanelParentView = isDefined(sidePanelPageInstanceId)
        ? store.get(
            contextStoreRecordShowParentViewComponentState.atomFamily({
              instanceId: sidePanelPageInstanceId,
            }),
          )
        : undefined;

      const sidePanelTabListInstanceId = isDefined(sidePanelPageInstanceId)
        ? getRecordPageTabListInstanceId({
            recordId,
            objectNameSingular,
            sidePanelPageInstanceId,
            store,
          })
        : undefined;

      // A full page already on this record shows its current tab, so there is
      // no earlier visit to forget and the URL carries any tab change over.
      if (!isMatchingPathname(window.location.pathname, recordPath)) {
        setRecordPageActiveTabId({
          recordId,
          objectNameSingular,
          tabId: isDefined(sidePanelTabListInstanceId)
            ? store.get(
                activeTabIdComponentState.atomFamily({
                  instanceId: sidePanelTabListInstanceId,
                }),
              )
            : null,
          store,
        });
      }

      navigateApp(
        AppPath.RecordShowPage,
        { objectNameSingular, objectRecordId: recordId },
        isDefined(expandedRoutedLocation)
          ? Object.fromEntries(
              new URLSearchParams(expandedRoutedLocation.search),
            )
          : undefined,
        {
          surface: 'main',
          hash:
            expandedRoutedLocation?.hash ??
            `#${encodeURIComponent(fallbackTabId)}`,
          state: { returnLocation: getPathWithoutSidePanel(window.location) },
          onDestinationPageInitialization: (destinationPageId) =>
            store.set(
              contextStoreRecordShowParentViewComponentState.atomFamily({
                instanceId: destinationPageId,
              }),
              sidePanelParentView?.parentViewObjectNameSingular ===
                objectNameSingular
                ? sidePanelParentView
                : undefined,
            ),
        },
      );

      if (isDefined(sidePanelPageInstanceId)) {
        const baseCommandMenuInstanceId =
          computeRecordShowComponentInstanceId(recordId);
        const commandMenuInstanceId =
          workspaceSurface.type === 'side-panel'
            ? `${baseCommandMenuInstanceId}-${workspaceSurface.instanceId}`
            : baseCommandMenuInstanceId;

        closeDropdown(
          getSidePanelCommandMenuDropdownIdFromCommandMenuId(
            commandMenuInstanceId,
          ),
        );
      }

      void closeSidePanelMenu();
    },
    [
      closeDropdown,
      closeSidePanelMenu,
      navigateApp,
      sidePanelPageInstanceId,
      store,
      workspaceSurface.instanceId,
      workspaceSurface.type,
    ],
  );

  return { navigateToRecordPage };
};
