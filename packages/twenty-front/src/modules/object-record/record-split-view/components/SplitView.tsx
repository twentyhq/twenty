import { styled } from '@linaria/react';
import { type ReactNode, useCallback, useContext, useMemo } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { objectMetadataItemFamilySelector } from '@/object-metadata/states/objectMetadataItemFamilySelector';
import { SplitViewPaneNavigatorProvider } from '@/object-record/record-split-view/components/SplitViewPaneNavigatorProvider';
import { SplitViewSecondPane } from '@/object-record/record-split-view/components/SplitViewSecondPane';
import { RECORD_SPLIT_VIEW_LIST_PANE_WIDTH } from '@/object-record/record-split-view/constants/RecordSplitViewListPaneWidth';
import {
  SplitViewPaneContext,
  type SplitViewPaneContextValue,
} from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';
import { getSplitViewPaneLocationFromTo } from '@/object-record/record-split-view/utils/getSplitViewPaneLocationFromTo';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { getSplitViewSecondPaneClosePath } from '@/object-record/record-split-view/utils/getSplitViewSecondPaneClosePath';
import { getSplitViewTrailPageNavigation } from '@/object-record/record-split-view/utils/getSplitViewTrailPageNavigation';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';
import { getSplitViewPaneObjectName } from '@/object-record/record-split-view/utils/getSplitViewPaneObjectName';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

const StyledPane = styled.div`
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;

  &[data-is-list-beside-record='true'] {
    flex: 0 0 ${RECORD_SPLIT_VIEW_LIST_PANE_WIDTH}px;
  }

  &[data-is-hidden='true'] {
    display: none;
  }

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
  }
`;

const getOtherPane = (pane: SplitViewPane): SplitViewPane =>
  pane === 'first' ? 'second' : 'first';

type SplitViewProps = {
  children: ReactNode;
};

export const SplitView = ({ children }: SplitViewProps) => {
  const location = useLocation();
  const isMobile = useIsMobile();
  const appNavigator = useContext(AppNavigatorContext);

  const paneLocations = useMemo(
    () => getSplitViewPaneLocations(location),
    [location],
  );
  const splitViewHistoryState = useMemo(
    () => getSplitViewHistoryState(location.state),
    [location.state],
  );
  const firstPaneObjectName = isDefined(paneLocations)
    ? getSplitViewPaneObjectName(paneLocations.firstPaneLocation.pathname)
    : null;

  const firstPaneObjectMetadataItem = useAtomFamilySelectorValue(
    objectMetadataItemFamilySelector,
    firstPaneObjectName ?? { objectName: '', objectNameType: 'plural' },
  );
  const [hiddenPane, setHiddenPane] = useAtomFamilyState(
    splitViewHiddenPaneFamilyState,
    firstPaneObjectMetadataItem?.id ?? '',
  );

  const revealSecondPane = useCallback(() => {
    if (hiddenPane === 'second') {
      setHiddenPane(null);
    }
  }, [hiddenPane, setHiddenPane]);

  const getPaneContextValue = ({
    pane,
    splitViewPaneLocations,
  }: {
    pane: SplitViewPane;
    splitViewPaneLocations: SplitViewPaneLocations;
  }): SplitViewPaneContextValue => {
    const otherPane = getOtherPane(pane);
    const isOtherPaneHidden = hiddenPane === otherPane;

    return {
      pane,
      paneLocations: splitViewPaneLocations,
      isOtherPaneHidden,
      toggleOtherPane: () =>
        setHiddenPane(isOtherPaneHidden ? null : otherPane),
      openInPane: (path: string) => {
        assertIsDefinedOrThrow(appNavigator);

        const splitViewNavigation = getSplitViewNavigation({
          pane,
          paneLocations: splitViewPaneLocations,
          splitViewHistoryState,
          destinationLocation: getSplitViewPaneLocationFromTo(path),
          shouldStayInPane: true,
        });

        if (!isDefined(splitViewNavigation)) {
          appNavigator.push(path);

          return;
        }

        appNavigator.push(
          splitViewNavigation.path,
          getStateWithSplitViewHistoryState({
            splitViewHistoryState: splitViewNavigation.splitViewHistoryState,
          }),
        );
      },
      closeSecondPane: () => {
        assertIsDefinedOrThrow(appNavigator);

        appNavigator.push(
          getSplitViewSecondPaneClosePath({
            paneLocations: splitViewPaneLocations,
            splitViewHistoryState,
          }),
        );
      },
      trailPaths:
        pane === 'second' ? splitViewHistoryState.secondPaneTrail : [],
      openTrailPage: (trailIndex: number) => {
        assertIsDefinedOrThrow(appNavigator);

        const trailPageNavigation = getSplitViewTrailPageNavigation({
          paneLocations: splitViewPaneLocations,
          splitViewHistoryState,
          trailIndex,
        });

        if (!isDefined(trailPageNavigation)) {
          return;
        }

        appNavigator.push(
          trailPageNavigation.path,
          getStateWithSplitViewHistoryState({
            splitViewHistoryState: trailPageNavigation.splitViewHistoryState,
          }),
        );
      },
    };
  };

  const isListBesideRecord =
    isDefined(paneLocations) &&
    hiddenPane !== 'second' &&
    isDefined(
      matchPath(
        AppPath.RecordIndexPage,
        paneLocations.firstPaneLocation.pathname,
      ),
    ) &&
    isDefined(
      matchPath(
        AppPath.RecordShowPage,
        paneLocations.secondPaneLocation.pathname,
      ),
    );

  return (
    <>
      <StyledPane
        data-is-hidden={
          isDefined(paneLocations) && (isMobile || hiddenPane === 'first')
        }
        data-is-list-beside-record={isListBesideRecord}
      >
        <SplitViewPaneNavigatorProvider
          pane="first"
          paneLocations={paneLocations}
          splitViewHistoryState={splitViewHistoryState}
          onSecondPaneNavigation={revealSecondPane}
        >
          <SplitViewPaneContext.Provider
            value={
              isDefined(paneLocations)
                ? getPaneContextValue({
                    pane: 'first',
                    splitViewPaneLocations: paneLocations,
                  })
                : null
            }
          >
            {children}
          </SplitViewPaneContext.Provider>
        </SplitViewPaneNavigatorProvider>
      </StyledPane>
      {isDefined(paneLocations) && (
        <StyledPane data-is-hidden={!isMobile && hiddenPane === 'second'}>
          <SplitViewSecondPane
            splitViewPaneContextValue={getPaneContextValue({
              pane: 'second',
              splitViewPaneLocations: paneLocations,
            })}
            splitViewHistoryState={splitViewHistoryState}
            onSecondPaneNavigation={revealSecondPane}
          />
        </StyledPane>
      )}
    </>
  );
};
