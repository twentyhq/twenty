import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';

export const isSplitViewListBesideRecord = ({
  firstPaneLocation,
  secondPaneLocation,
}: SplitViewPaneLocations) =>
  isDefined(matchPath(AppPath.RecordIndexPage, firstPaneLocation.pathname)) &&
  isDefined(matchPath(AppPath.RecordShowPage, secondPaneLocation.pathname));
