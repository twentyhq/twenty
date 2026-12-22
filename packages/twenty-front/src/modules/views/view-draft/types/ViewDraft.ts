import { type View } from '@/views/types/View';
import { type ViewField } from '@/views/types/ViewField';
import { type ViewFiltersAndSorts } from '@/views/types/ViewFiltersAndSorts';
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

export type ViewFieldChanges = Partial<
  Pick<
    ViewField,
    | 'position'
    | 'size'
    | 'isVisible'
    | 'aggregateOperation'
    | 'relationScope'
    | 'relationTargetFieldMetadataId'
    | 'label'
  >
>;

// Holds only what was edited, so changes a teammate saves meanwhile still show
export type ViewDraft = {
  settings: Partial<ViewDisplaySettings>;
  createdViewFields: ViewField[];
  viewFieldChangesById: Record<string, ViewFieldChanges>;
  removedViewFieldIds: string[];
  viewGroups: ViewGroup[];
  filtersAndSorts?: ViewFiltersAndSorts;
};
