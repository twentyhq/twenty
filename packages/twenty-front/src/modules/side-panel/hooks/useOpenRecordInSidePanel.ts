import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { useOpenRoutedPageInSidePanel } from '@/side-panel/routing/hooks/useOpenRoutedPageInSidePanel';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { releaseRemovedRoutedFlowStateScopes } from '@/side-panel/routing/utils/releaseRemovedRoutedFlowStateScopes';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { getLabelIdentifierFieldMetadataItem } from '@/object-metadata/utils/getLabelIdentifierFieldMetadataItem';
import { newRecordTitleCellToOpenState } from '@/object-record/record-title-cell/states/newRecordTitleCellToOpenState';
import { getRecordPageTabListInstanceId } from '@/page-layout/utils/getRecordPageTabListInstanceId';
import { setRecordPageActiveTabId } from '@/page-layout/utils/setRecordPageActiveTabId';
import { getRecordShowParamsFromPath } from '@/side-panel/routing/utils/getRecordShowParamsFromPath';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import {
  AppPath,
  SidePanelPages,
  StandardObjectNameSingular,
} from 'twenty-shared/types';

import { useRunWorkflowRunOpeningInSidePanelEffects } from '@/workflow/hooks/useRunWorkflowRunOpeningInSidePanelEffects';
import { t } from '@lingui/core/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { useIsMobile } from 'twenty-ui/utilities';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useOpenRecordInSidePanel = () => {
  const store = useStore();

  const { closeSidePanelMenu } = useSidePanelMenu();
  const { openRoutedPageInSidePanel } = useOpenRoutedPageInSidePanel();
  const { runWorkflowRunOpeningInSidePanelEffects } =
    useRunWorkflowRunOpeningInSidePanelEffects();

  const isMobile = useIsMobile();
  const navigate = useNavigateApp();

  const openRecordInSidePanel = useCallback(
    ({
      recordId,
      objectNameSingular,
      tab,
      isNewRecord = false,
      resetNavigationStack = false,
      onDestinationPageInitialization,
    }: {
      recordId: string;
      objectNameSingular: string;
      tab?: string;
      isNewRecord?: boolean;
      resetNavigationStack?: boolean;
      onDestinationPageInitialization?: OnDestinationPageInitialization;
    }) => {
      if (isMobile) {
        // Mobile escapes the panel router and cannot hand its hash to the main navigator, so seed the main tab
        if (isDefined(tab)) {
          setRecordPageActiveTabId({
            recordId,
            objectNameSingular,
            tabId: tab,
            store,
          });
        }

        const objectMetadataItemForRecordPage = store.get(
          objectMetadataItemFamilySelector.selectorFamily({
            objectName: objectNameSingular,
            objectNameType: 'singular',
          }),
        );

        const labelIdentifierField = isDefined(objectMetadataItemForRecordPage)
          ? getLabelIdentifierFieldMetadataItem(objectMetadataItemForRecordPage)
          : undefined;

        if (isNewRecord && isDefined(labelIdentifierField)) {
          store.set(newRecordTitleCellToOpenState.atom, {
            recordId,
            fieldName: labelIdentifierField.name,
          });
        }

        closeSidePanelMenu();

        // Main outlet on purpose: on mobile the panel is the viewport being escaped
        navigate(
          AppPath.RecordShowPage,
          {
            objectNameSingular,
            objectRecordId: recordId,
          },
          undefined,
          { surface: 'main', onDestinationPageInitialization },
        );

        return;
      }

      const navigationStack = store.get(sidePanelNavigationStackState.atom);
      const viewSettingsPageIndex = store.get(isSidePanelOpenedState.atom)
        ? navigationStack.findIndex(
            ({ page }) => page === SidePanelPages.ViewSettings,
          )
        : -1;
      // Leaving the settings of a view drops its unsaved changes, so the record opens on top
      const shouldKeepViewSettings = viewSettingsPageIndex !== -1;
      const shouldResetNavigationStack =
        resetNavigationStack && !shouldKeepViewSettings;

      const currentNavigationStackItem = navigationStack.at(-1);
      const currentRoutedLocation = currentNavigationStackItem?.routedLocation;
      const recordPath = getAppPath(AppPath.RecordShowPage, {
        objectNameSingular,
        objectRecordId: recordId,
      });
      const recordPathWithTab = isDefined(tab)
        ? `${recordPath}#${encodeURIComponent(tab)}`
        : recordPath;

      if (
        isDefined(currentNavigationStackItem) &&
        currentRoutedLocation?.pathname === recordPath
      ) {
        if (isDefined(tab) || shouldResetNavigationStack) {
          openRoutedPageInSidePanel({
            path: recordPathWithTab,
            pageTitle: currentNavigationStackItem.pageTitle,
            replaceCurrent: true,
            resetNavigationStack: shouldResetNavigationStack,
          });
        }

        onDestinationPageInitialization?.(currentNavigationStackItem.pageId);

        return;
      }

      const objectMetadataItem = store.get(
        objectMetadataItemFamilySelector.selectorFamily({
          objectName: objectNameSingular,
          objectNameType: 'singular',
        }),
      );

      if (!objectMetadataItem) {
        throw new Error(
          doNotTranslate(
            `No object metadata item found for object name ${objectNameSingular}`,
          ),
        );
      }

      const currentRecord = isDefined(currentRoutedLocation)
        ? getRecordShowParamsFromPath(currentRoutedLocation.pathname)
        : null;

      const currentTabListInstanceId =
        store.get(isSidePanelOpenedState.atom) &&
        isDefined(currentNavigationStackItem) &&
        currentRecord?.objectNameSingular === objectNameSingular
          ? getRecordPageTabListInstanceId({
              recordId: currentRecord.objectRecordId,
              objectNameSingular,
              sidePanelPageInstanceId: currentNavigationStackItem.pageId,
              store,
            })
          : undefined;

      const currentTabId = isDefined(currentTabListInstanceId)
        ? store.get(
            activeTabIdComponentState.atomFamily({
              instanceId: currentTabListInstanceId,
            }),
          )
        : null;

      if (resetNavigationStack && shouldKeepViewSettings) {
        const remainingItems = navigationStack.slice(
          0,
          viewSettingsPageIndex + 1,
        );

        store.set(sidePanelNavigationStackState.atom, remainingItems);
        releaseRemovedRoutedFlowStateScopes({
          removedItems: navigationStack.slice(viewSettingsPageIndex + 1),
          remainingItems,
        });
      }

      const pageComponentInstanceId = openRoutedPageInSidePanel({
        path: recordPathWithTab,
        pageTitle: isNewRecord
          ? t`New ${objectMetadataItem.labelSingular}`
          : undefined,
        resetNavigationStack: shouldResetNavigationStack,
      });

      if (!isDefined(pageComponentInstanceId)) {
        return;
      }

      if (!isDefined(tab) && isDefined(currentTabId)) {
        setRecordPageActiveTabId({
          recordId,
          objectNameSingular,
          tabId: currentTabId,
          sidePanelPageInstanceId: pageComponentInstanceId,
          store,
        });
      }

      if (objectNameSingular === StandardObjectNameSingular.WorkflowRun) {
        runWorkflowRunOpeningInSidePanelEffects({
          objectMetadataItem,
          recordId,
        });
      }

      if (isNewRecord) {
        const labelIdentifierField =
          getLabelIdentifierFieldMetadataItem(objectMetadataItem);

        if (isDefined(labelIdentifierField)) {
          store.set(newRecordTitleCellToOpenState.atom, {
            recordId,
            fieldName: labelIdentifierField.name,
          });
        }
      }

      onDestinationPageInitialization?.(pageComponentInstanceId);
    },
    [
      closeSidePanelMenu,
      isMobile,
      navigate,
      openRoutedPageInSidePanel,
      runWorkflowRunOpeningInSidePanelEffects,
      store,
    ],
  );

  return {
    openRecordInSidePanel,
  };
};
