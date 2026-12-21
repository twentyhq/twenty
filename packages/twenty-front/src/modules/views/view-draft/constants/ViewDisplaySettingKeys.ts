import { type ViewDisplaySettings } from '@/views/view-draft/types/ViewDraft';

export const VIEW_DISPLAY_SETTING_KEYS = [
  'name',
  'icon',
  'isPrivate',
  'type',
  'isCompact',
  'mainGroupByFieldMetadataId',
  'shouldHideEmptyGroups',
  'shouldDisplayGroupsAsTabs',
  'groupLoadLimit',
  'kanbanAggregateOperation',
  'kanbanAggregateOperationFieldMetadataId',
  'kanbanColumnWidth',
  'calendarLayout',
  'calendarFieldMetadataId',
  'calendarEndFieldMetadataId',
  'listPinnedFieldMetadataId',
] as const satisfies (keyof ViewDisplaySettings)[];
