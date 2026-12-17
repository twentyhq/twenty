import { type View } from '@/views/types/View';
import { type ViewFilter } from '@/views/types/ViewFilter';

export type RecordIndexViewScope = {
  views: View[];
  currentView: View;
  fallbackViewId?: string;
  lockedFilter?: ViewFilter;
  getLockedFilter?: (filters: ViewFilter[]) => ViewFilter | undefined;
};
