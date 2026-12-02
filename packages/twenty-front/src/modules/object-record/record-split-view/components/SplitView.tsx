import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

import { SplitViewPaneProvider } from '@/object-record/record-split-view/components/SplitViewPaneProvider';
import { SplitViewRecordParentViewsEffect } from '@/object-record/record-split-view/components/SplitViewRecordParentViewsEffect';
import { SplitViewSecondPaneRevealEffect } from '@/object-record/record-split-view/components/SplitViewSecondPaneRevealEffect';
import { SplitViewSecondPane } from '@/object-record/record-split-view/components/SplitViewSecondPane';
import { RECORD_SPLIT_VIEW_LIST_PANE_WIDTH } from '@/object-record/record-split-view/constants/RecordSplitViewListPaneWidth';
import { useSplitViewPaneVisibility } from '@/object-record/record-split-view/hooks/useSplitViewPaneVisibility';
import { useSplitViewRoute } from '@/object-record/record-split-view/hooks/useSplitViewRoute';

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

    &[data-is-hidden-when-printing='true'] {
      display: none;
    }
  }
`;

type SplitViewProps = {
  children: ReactNode;
};

export const SplitView = ({ children }: SplitViewProps) => {
  const splitView = useSplitViewRoute();
  const visibility = useSplitViewPaneVisibility(
    splitView?.paneLocations.firstPaneLocation,
  );
  const isMobile = useIsMobile();
  const isInSplitView = isDefined(splitView);
  const isFirstPaneHidden =
    isInSplitView && (isMobile || visibility.hiddenPane === 'first');
  const isSecondPaneHidden = !isMobile && visibility.hiddenPane === 'second';
  const shouldPrintSecondPane =
    isInSplitView &&
    !isSecondPaneHidden &&
    (isFirstPaneHidden ||
      splitView.paneLocations.secondPaneLocation.type === 'record');

  return (
    <>
      <SplitViewSecondPaneRevealEffect
        revealId={splitView?.splitViewHistoryState.secondPaneRevealId}
        objectMetadataId={visibility.objectMetadataId}
      />
      <SplitViewRecordParentViewsEffect isInSplitView={isInSplitView} />
      <StyledPane
        data-is-hidden={isFirstPaneHidden}
        data-is-hidden-when-printing={shouldPrintSecondPane}
        data-is-list-beside-record={
          isInSplitView &&
          !isSecondPaneHidden &&
          splitView.paneLocations.firstPaneLocation.type === 'list' &&
          splitView.paneLocations.secondPaneLocation.type === 'record'
        }
      >
        <SplitViewPaneProvider
          pane="first"
          splitView={splitView}
          visibility={visibility}
        >
          {children}
        </SplitViewPaneProvider>
      </StyledPane>
      {isInSplitView && (
        <StyledPane
          data-is-hidden={isSecondPaneHidden}
          data-is-hidden-when-printing={!shouldPrintSecondPane}
        >
          <SplitViewPaneProvider
            pane="second"
            splitView={splitView}
            visibility={visibility}
          >
            <SplitViewSecondPane
              location={splitView.paneLocations.secondPaneLocation}
            />
          </SplitViewPaneProvider>
        </StyledPane>
      )}
    </>
  );
};
