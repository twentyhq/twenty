import { type SaveViewInput } from 'src/engine/metadata-modules/view/tools/schemas/save-view-input.schema';

// What upsertViewWidget lets the Layouts permission change on a widget view;
// a set lists the keys allowed in each entry, null allows every key
export const WIDGET_VIEW_LAYOUTS_EDITABLE_INPUT_KEYS: ReadonlyMap<
  string,
  ReadonlySet<string> | null
> = new Map<keyof SaveViewInput, ReadonlySet<string> | null>([
  ['id', null],
  ['type', null],
  ['mainGroupByFieldName', null],
  ['shouldHideEmptyGroups', null],
  ['kanbanAggregateOperation', null],
  ['kanbanAggregateOperationFieldName', null],
  ['calendarLayout', null],
  ['calendarFieldName', null],
  ['calendarEndFieldName', null],
  [
    'fields',
    new Set([
      'fieldName',
      'fieldMetadataId',
      'isVisible',
      'size',
      'aggregateOperation',
    ]),
  ],
  ['filterGroups', null],
  ['filters', null],
  ['sorts', new Set(['fieldName', 'fieldMetadataId', 'direction'])],
]);
