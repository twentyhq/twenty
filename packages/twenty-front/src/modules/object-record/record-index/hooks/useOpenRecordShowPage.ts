import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { shouldOpenRecordInSecondPane } from '@/object-record/record-index/utils/shouldOpenRecordInSecondPane';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { AppPath, type OpenRecordIn } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useOpenRecordShowPage = () => {
  const store = useStore();
  const navigate = useNavigateApp();
  const pane = useContext(PaneContext);
  const contextStoreInstanceId = useContextStoreInstanceId();

  const openRecordShowPage = useCallback(
    ({
      objectNameSingular,
      recordId,
      openRecordIn,
      onDestinationPageInitialization,
    }: {
      objectNameSingular: string;
      recordId: string;
      openRecordIn: OpenRecordIn;
      onDestinationPageInitialization?: OnDestinationPageInitialization;
    }) => {
      const recordShowPathParams = {
        objectNameSingular,
        objectRecordId: recordId,
      };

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
        pane.openInSecondPane({
          to: getAppPath(AppPath.RecordShowPage, recordShowPathParams),
          options: { onDestinationPageInitialization },
        });

        return;
      }

      navigate(AppPath.RecordShowPage, recordShowPathParams, undefined, {
        onDestinationPageInitialization,
      });
    },
    [contextStoreInstanceId, navigate, pane, store],
  );

  return { openRecordShowPage };
};
