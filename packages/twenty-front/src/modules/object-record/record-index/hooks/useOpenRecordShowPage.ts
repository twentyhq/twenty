import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { type RecordShowPageDestination } from '@/object-record/record-index/types/RecordShowPageDestination';
import { getRecordShowPagePath } from '@/object-record/record-index/utils/getRecordShowPagePath';
import { shouldOpenRecordInSecondPane } from '@/object-record/record-index/utils/shouldOpenRecordInSecondPane';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { type OpenRecordIn } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

type OpenRecordShowPageOptions = {
  openRecordIn: OpenRecordIn;
  onDestinationPageInitialization?: OnDestinationPageInitialization;
} & RecordShowPageDestination;

export const useOpenRecordShowPage = () => {
  const store = useStore();
  const appNavigator = useContext(AppNavigatorContext);
  const pane = useContext(PaneContext);
  const contextStoreInstanceId = useContextStoreInstanceId();

  const openRecordShowPage = useCallback(
    ({
      openRecordIn,
      onDestinationPageInitialization,
      ...destination
    }: OpenRecordShowPageOptions) => {
      const recordShowPagePath = getRecordShowPagePath(destination);
      const options = { onDestinationPageInitialization };

      if (
        isDefined(pane) &&
        shouldOpenRecordInSecondPane({
          openRecordIn,
          isLayoutCustomizationModeEnabled: store.get(
            isLayoutCustomizationModeEnabledState.atom,
          ),
          isInSplitView: store.get(isSplitViewOpenSelector.atom),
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

      assertIsDefinedOrThrow(appNavigator);
      appNavigator.push(recordShowPagePath, undefined, options);
    },
    [appNavigator, contextStoreInstanceId, pane, store],
  );

  return { openRecordShowPage };
};
