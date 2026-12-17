import { type View } from '@/views/types/View';

export type ViewCountFilters = Pick<
  View,
  | 'viewFilters'
  | 'viewFilterGroups'
  | 'anyFieldFilterValue'
  | 'presetFilter'
  | 'mainGroupByFieldMetadataId'
  | 'viewGroups'
>;
