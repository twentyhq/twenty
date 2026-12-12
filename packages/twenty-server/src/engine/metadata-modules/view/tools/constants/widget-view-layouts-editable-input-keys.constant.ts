import { type SaveViewInput } from 'src/engine/metadata-modules/view/tools/schemas/save-view-input.schema';

// What upsertViewWidget lets the Layouts permission change on a widget view
export const WIDGET_VIEW_LAYOUTS_EDITABLE_INPUT_KEYS: ReadonlySet<string> =
  new Set<keyof SaveViewInput>([
    'id',
    'type',
    'mainGroupByFieldName',
    'shouldHideEmptyGroups',
    'kanbanAggregateOperation',
    'kanbanAggregateOperationFieldName',
    'calendarLayout',
    'calendarFieldName',
    'calendarEndFieldName',
    'fields',
    'filterGroups',
    'filters',
    'sorts',
  ]);
