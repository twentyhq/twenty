import { FocusedPaneNavigatorProvider } from '@/pane-page/components/FocusedPaneNavigatorProvider';
import {
  SidePanelSearchRecordItemContent,
  type SidePanelSearchRecordItemContentProps,
} from '@/side-panel/pages/search/components/SidePanelSearchRecordItemContent';

type SidePanelSearchRecordItemProps = SidePanelSearchRecordItemContentProps;

export const SidePanelSearchRecordItem = ({
  item,
  anchorRef,
  shouldDisplayObjectLabel,
}: SidePanelSearchRecordItemProps) => (
  <FocusedPaneNavigatorProvider>
    <SidePanelSearchRecordItemContent
      item={item}
      anchorRef={anchorRef}
      shouldDisplayObjectLabel={shouldDisplayObjectLabel}
    />
  </FocusedPaneNavigatorProvider>
);
