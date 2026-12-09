import { isDefined } from 'twenty-shared/utils';

import { parseSplitViewPanePathnames } from '@/app/routing/split-view/utils/parseSplitViewPanePathnames';

export const getPanePathnames = (pathname: string | undefined) => {
  const splitViewPanePathnames = isDefined(pathname)
    ? parseSplitViewPanePathnames(pathname)
    : null;

  return splitViewPanePathnames ?? { first: pathname, second: null };
};
