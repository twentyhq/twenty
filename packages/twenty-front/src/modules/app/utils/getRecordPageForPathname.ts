import { isDefined } from 'twenty-shared/utils';

import { getSplitViewPanePathnames } from '@/object-record/record-split-view/utils/getSplitViewPanePathnames';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';

export const getRecordPageForPathname = (pathname: string) => {
  const split = getSplitViewPanePathnames(pathname);
  const firstPage = matchRecordPagePath(split?.firstPanePathname ?? pathname);

  if (!isDefined(firstPage)) {
    return null;
  }

  const secondPage = isDefined(split)
    ? matchRecordPagePath(split.secondPanePathname)
    : null;
  const isSplitView = isDefined(split);
  const recordShowPages =
    isSplitView && !isDefined(secondPage)
      ? []
      : [firstPage, secondPage].filter((page) => page?.type === 'record');

  return { ...firstPage, isSplitView, recordShowPages };
};
