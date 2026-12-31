import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { type RecordShowPageDestination } from '@/object-record/record-index/types/RecordShowPageDestination';
import { getRecordShowPagePath } from '@/object-record/record-index/utils/getRecordShowPagePath';
import { keepActiveTabWhenReplacingSecondPaneRecord } from '@/object-record/record-index/utils/keepActiveTabWhenReplacingSecondPaneRecord';
import { resolveOpenRecordIn } from '@/object-record/record-index/utils/resolveOpenRecordIn';
import { shouldOpenRecordInSecondPane } from '@/object-record/record-index/utils/shouldOpenRecordInSecondPane';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { openRecordInPreferenceState } from '@/workspace-member/states/openRecordInPreferenceState';
import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

type OpenRecordShowPageOptions = {
  objectNameSingular: string;
  shouldOpenBesideCurrentPage?: boolean;
  onDestinationPageInitialization?: OnDestinationPageInitialization;
} & RecordShowPageDestination;

export const useOpenRecordShowPage = () => {
  const store = useStore();
  const appNavigator = useContext(AppNavigatorContext);
  const pane = useContext(PaneContext);
  const isMobile = useIsMobile();

  const openRecordShowPage = useCallback(
    ({
      shouldOpenBesideCurrentPage,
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
        shouldOpenBesideCurrentPage,
      });

      if (isDefined(pane) && store.get(isSplitViewOpenSelector.atom)) {
        keepActiveTabWhenReplacingSecondPaneRecord({
          secondPaneLocation: pane.getLocation('second'),
          destinationPath: recordShowPagePath,
          store,
        });
      }

      if (
        isDefined(pane) &&
        shouldOpenRecordInSecondPane({
          openRecordIn,
          isLayoutCustomizationModeEnabled: store.get(
            isLayoutCustomizationModeEnabledState.atom,
          ),
          sourcePanePosition: pane.panePosition,
          sourcePaneLocation: pane.getLocation(),
          destinationPath: recordShowPagePath,
        })
      ) {
        pane.openInSecondPane({ to: recordShowPagePath, options });

        return;
      }

      assertIsDefinedOrThrow(appNavigator);
      appNavigator.push(recordShowPagePath, undefined, options);
    },
    [appNavigator, isMobile, pane, store],
  );

  return { openRecordShowPage };
};
