import { SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE } from '@/pane-page/constants/SplitViewListPaneWidthCssVariable';

export const setSplitViewListPaneWidthCssVariable = ({
  panesElement,
  listPaneWidth,
}: {
  panesElement: HTMLElement | null;
  listPaneWidth: number;
}) => {
  panesElement?.style.setProperty(
    SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE,
    `${listPaneWidth}px`,
  );
};
