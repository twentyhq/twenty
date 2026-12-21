import { type View } from '@/views/types/View';
import { type ViewField } from '@/views/types/ViewField';
import { type ViewGroup } from '@/views/types/ViewGroup';

export type ViewDisplaySettings = Pick<
  View,
  | 'name'
  | 'icon'
  | 'isPrivate'
  | 'type'
  | 'isCompact'
  | 'mainGroupByFieldMetadataId'
  | 'shouldHideEmptyGroups'
  | 'shouldDisplayGroupsAsTabs'
  | 'groupLoadLimit'
  | 'kanbanAggregateOperation'
  | 'kanbanAggregateOperationFieldMetadataId'
  | 'kanbanColumnWidth'
  | 'calendarLayout'
  | 'calendarFieldMetadataId'
  | 'calendarEndFieldMetadataId'
  | 'listPinnedFieldMetadataId'
>;

// Holds only what was edited, so changes a teammate saves meanwhile still show
export type ViewDraft = {
  settings: Partial<ViewDisplaySettings>;
  viewFields: ViewField[];
  removedViewFieldIds: string[];
  viewGroups: ViewGroup[];
};
