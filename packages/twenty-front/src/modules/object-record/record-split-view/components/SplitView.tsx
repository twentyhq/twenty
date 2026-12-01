import { styled } from '@linaria/react';
import { type ReactNode, useContext } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SplitViewPaneNavigatorProvider } from '@/object-record/record-split-view/components/SplitViewPaneNavigatorProvider';
import { SplitViewSecondPane } from '@/object-record/record-split-view/components/SplitViewSecondPane';
import { RECORD_SPLIT_VIEW_LIST_PANE_WIDTH } from '@/object-record/record-split-view/constants/RecordSplitViewListPaneWidth';
import {
  SplitViewPaneContext,
  type SplitViewPaneContextValue,
} from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneLocation } from '@/object-record/record-split-view/types/SplitViewPaneLocation';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

const StyledSplitView = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
`;

const StyledPane = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
  min-width: 0;

  &[data-is-list-beside-record='true'] {
    flex: 0 0 ${RECORD_SPLIT_VIEW_LIST_PANE_WIDTH}px;
  }

  &[data-is-hidden='true'] {
    display: none;
  }
`;

const getOtherPane = (pane: SplitViewPane): SplitViewPane =>
  pane === 'first' ? 'second' : 'first';

const getPaneLocation = ({
  pane,
  paneLocations,
}: {
  pane: SplitViewPane;
  paneLocations: SplitViewPaneLocations;
}): SplitViewPaneLocation =>
  pane === 'first'
    ? paneLocations.firstPaneLocation
    : paneLocations.secondPaneLocation;

type SplitViewProps = {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'id'>;
  children: ReactNode;
};

export const SplitView = ({ objectMetadataItem, children }: SplitViewProps) => {
  const location = useLocation();
  const isMobile = useIsMobile();
  const appNavigator = useContext(AppNavigatorContext);
  const parentSplitViewPane = useContext(SplitViewPaneContext);
  const [hiddenPane, setHiddenPane] = useAtomFamilyState(
    splitViewHiddenPaneFamilyState,
    objectMetadataItem.id,
  );

  const paneLocations = getSplitViewPaneLocations(location);

  const getPaneContextValue = (
    pane: SplitViewPane,
    splitViewPaneLocations: SplitViewPaneLocations,
  ): SplitViewPaneContextValue => {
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

        const otherPaneLocation = getPaneLocation({
          pane: otherPane,
          paneLocations: splitViewPaneLocations,
        });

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
    <StyledSplitView>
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
                ? getPaneContextValue('first', paneLocations)
                : parentSplitViewPane
            }
          >
            {children}
          </SplitViewPaneContext.Provider>
        </SplitViewPaneNavigatorProvider>
      </StyledPane>
      {isDefined(paneLocations) && (
        <StyledPane data-is-hidden={!isMobile && hiddenPane === 'second'}>
          <SplitViewSecondPane
            splitViewPaneContextValue={getPaneContextValue(
              'second',
              paneLocations,
            )}
          />
        </StyledPane>
      )}
    </StyledSplitView>
  );
};
