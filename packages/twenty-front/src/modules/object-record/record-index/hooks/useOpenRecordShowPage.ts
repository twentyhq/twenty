import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { type RecordShowPageDestination } from '@/object-record/record-index/types/RecordShowPageDestination';
import { getRecordsToCopyActiveTabBetweenInSecondPane } from '@/object-record/record-index/utils/getRecordsToCopyActiveTabBetweenInSecondPane';
import { getRecordShowPagePath } from '@/object-record/record-index/utils/getRecordShowPagePath';
import { resolveOpenRecordIn } from '@/object-record/record-index/utils/resolveOpenRecordIn';
import { shouldOpenRecordInSecondPane } from '@/object-record/record-index/utils/shouldOpenRecordInSecondPane';
import { copyRecordPageActiveTabId } from '@/page-layout/utils/copyRecordPageActiveTabId';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { openRecordInPreferenceState } from '@/workspace-member/states/openRecordInPreferenceState';
import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

type OpenRecordShowPageOptions = {
  objectNameSingular: string;
  onDestinationPageInitialization?: OnDestinationPageInitialization;
} & RecordShowPageDestination;

export const useOpenRecordShowPage = () => {
  const store = useStore();
  const appNavigator = useContext(AppNavigatorContext);
  const pane = useContext(PaneContext);
  const contextStoreInstanceId = useContextStoreInstanceId();
  const isMobile = useIsMobile();

  const openRecordShowPage = useCallback(
    ({
      onDestinationPageInitialization,
      ...destination
    }: OpenRecordShowPageOptions) => {
      const recordShowPagePath = getRecordShowPagePath(destination);
      const options = { onDestinationPageInitialization };

      const objectMetadataItem = store.get(
        objectMetadataItemFamilySelector.selectorFamily({
          objectName: destination.objectNameSingular,
          objectNameType: 'singular',
        }),
      );

      const openRecordIn = resolveOpenRecordIn({
        objectOpenRecordIn: objectMetadataItem?.openRecordIn,
        openRecordInPreference: store.get(openRecordInPreferenceState.atom),
        isMobile,
      });

      const isInSplitView = store.get(isSplitViewOpenSelector.atom);

      if (
        isDefined(pane) &&
        shouldOpenRecordInSecondPane({
          openRecordIn,
          isLayoutCustomizationModeEnabled: store.get(
            isLayoutCustomizationModeEnabledState.atom,
          ),
          isInSplitView,
          pageType: store.get(
            contextStoreCurrentPageTypeComponentState.atomFamily({
              instanceId: contextStoreInstanceId,
            }),
          ),
        })
      ) {
        pane.openInSecondPane({ to: recordShowPagePath, options });

        return;
      }

      const recordsToCopyActiveTabBetween =
        isDefined(pane) && isInSplitView
          ? getRecordsToCopyActiveTabBetweenInSecondPane({
              secondPaneLocation: pane.getLocation('second'),
              destinationPath: recordShowPagePath,
            })
          : null;

      if (isDefined(recordsToCopyActiveTabBetween)) {
        copyRecordPageActiveTabId({ ...recordsToCopyActiveTabBetween, store });
      }

      assertIsDefinedOrThrow(appNavigator);
      appNavigator.push(recordShowPagePath, undefined, options);
    },
    [appNavigator, contextStoreInstanceId, isMobile, pane, store],
  );

  return { openRecordShowPage };
};
