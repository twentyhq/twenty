import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useIsMobile } from 'twenty-ui/utilities';

import { SplitViewPaneProvider } from '@/object-record/record-split-view/components/SplitViewPaneProvider';
import { SplitViewSecondPane } from '@/object-record/record-split-view/components/SplitViewSecondPane';
import { RECORD_SPLIT_VIEW_LIST_PANE_WIDTH } from '@/object-record/record-split-view/constants/RecordSplitViewListPaneWidth';
import { useSplitViewState } from '@/object-record/record-split-view/hooks/useSplitViewState';
import { isSplitViewListBesideRecord } from '@/object-record/record-split-view/utils/isSplitViewListBesideRecord';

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

type SplitViewProps = {
  children: ReactNode;
};

export const SplitView = ({ children }: SplitViewProps) => {
  const splitView = useSplitViewState();
  const isMobile = useIsMobile();

  return (
    <>
      <StyledPane
        data-is-hidden={
          isDefined(splitView) && (isMobile || splitView.hiddenPane === 'first')
        }
        data-is-list-beside-record={
          isDefined(splitView) &&
          splitView.hiddenPane !== 'second' &&
          isSplitViewListBesideRecord(splitView.paneLocations)
        }
      >
        <SplitViewPaneProvider pane="first" splitView={splitView}>
          {children}
        </SplitViewPaneProvider>
      </StyledPane>
      {isDefined(splitView) && (
        <StyledPane
          data-is-hidden={!isMobile && splitView.hiddenPane === 'second'}
        >
          <SplitViewPaneProvider pane="second" splitView={splitView}>
            <SplitViewSecondPane
              location={splitView.paneLocations.secondPaneLocation}
            />
          </SplitViewPaneProvider>
        </StyledPane>
      )}
    </>
  );
};
