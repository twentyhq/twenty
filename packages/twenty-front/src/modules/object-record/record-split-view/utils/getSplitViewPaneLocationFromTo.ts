import { createPath, parsePath, type To } from 'react-router-dom';

import { type SplitViewPaneLocation } from '@/object-record/record-split-view/types/SplitViewPaneLocation';

export const getSplitViewPaneLocationFromTo = (
  to: To,
): SplitViewPaneLocation => {
  const {
    pathname = '',
    search = '',
    hash = '',
  } = parsePath(typeof to === 'string' ? to : createPath(to));

  return { pathname, search, hash };
};
