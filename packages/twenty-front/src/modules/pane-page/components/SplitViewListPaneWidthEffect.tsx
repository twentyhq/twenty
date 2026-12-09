import { type RefObject, useEffect } from 'react';

import { SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE } from '@/pane-page/constants/SplitViewListPaneWidthCssVariable';

type SplitViewListPaneWidthEffectProps = {
  panesRef: RefObject<HTMLDivElement | null>;
  listPaneWidth: number;
};

export const SplitViewListPaneWidthEffect = ({
  panesRef,
  listPaneWidth,
}: SplitViewListPaneWidthEffectProps) => {
  useEffect(() => {
    panesRef.current?.style.setProperty(
      SPLIT_VIEW_LIST_PANE_WIDTH_CSS_VARIABLE,
      `${listPaneWidth}px`,
    );
  }, [panesRef, listPaneWidth]);

  return null;
};
