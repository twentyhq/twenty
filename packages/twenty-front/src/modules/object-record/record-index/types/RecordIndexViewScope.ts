import { type View } from '@/views/types/View';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';

export type RecordIndexViewScope = {
  views: View[];
  currentView: View;
  fallbackViewId?: string;
  lockedFilter?: RecordFilter;
  reservedFieldMetadataId: string;
};
