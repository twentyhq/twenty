import { isDefined } from 'twenty-shared/utils';

import { parseSplitViewPagesFromWorkspacePathname } from '@/app/routing/split-view/utils/parseSplitViewPagesFromWorkspacePathname';

export const getPanePathnames = (pathname: string | undefined) => {
  const splitViewPages = isDefined(pathname)
    ? parseSplitViewPagesFromWorkspacePathname(pathname)
    : null;

  if (!isDefined(splitViewPages?.second)) {
    return { first: pathname, second: null };
  }

  return {
    first: splitViewPages.first.pathname,
    second: splitViewPages.second.pathname,
  };
};
