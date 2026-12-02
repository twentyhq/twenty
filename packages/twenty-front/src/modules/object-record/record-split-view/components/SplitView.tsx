import { styled } from '@linaria/react';
import { type ReactNode, useContext, useMemo } from 'react';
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
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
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
      closePane: () => {
        assertIsDefinedOrThrow(appNavigator);

        const otherPaneLocation =
          otherPane === 'first'
            ? splitViewPaneLocations.firstPaneLocation
            : splitViewPaneLocations.secondPaneLocation;

        appNavigator.push(
          `${otherPaneLocation.pathname}${otherPaneLocation.search}${otherPaneLocation.hash}`,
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
          />
        </StyledPane>
      )}
    </>
  );
};
