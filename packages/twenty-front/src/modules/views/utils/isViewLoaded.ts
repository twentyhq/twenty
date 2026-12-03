import { type FlatView } from '@/metadata-store/types/FlatView';
import { isDefined } from 'twenty-shared/utils';

export const isViewLoaded = (view: FlatView) =>
  isDefined(view.viewFieldIds) &&
  isDefined(view.viewFilterIds) &&
  isDefined(view.viewSortIds) &&
  isDefined(view.viewGroupIds) &&
  isDefined(view.viewFilterGroupIds) &&
  isDefined(view.viewFieldGroupIds);
