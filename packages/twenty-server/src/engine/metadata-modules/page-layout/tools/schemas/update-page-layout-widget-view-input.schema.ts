import {
  ViewCalendarLayout,
  ViewFilterGroupLogicalOperator,
} from 'twenty-shared/types';
import { z } from 'zod';

import { RECORD_TABLE_WIDGET_LAYOUTS } from 'src/engine/metadata-modules/page-layout/tools/constants/record-table-widget-layouts.constant';
import {
  viewFilterOperandInputSchema,
  viewFilterValueInputSchema,
} from 'src/engine/metadata-modules/view-filter/tools/schemas/view-filter-operand-and-value-input.schema';

const widgetViewFilterInputSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe(
      'Filter id from get_page_layout_widget to keep that filter; omit for a new one',
    ),
  fieldName: z.string().trim().min(1).describe('Field name on view.objectName'),
  operand: viewFilterOperandInputSchema,
  value: viewFilterValueInputSchema
    .optional()
    .describe(
      `${viewFilterValueInputSchema.description} Omit for operands that take no value (IS_IN_PAST, IS_TODAY...). CURRENCY values are in currency units (10000 = 10k), not micros, even with subFieldName amountMicros.`,
    ),
  subFieldName: z
    .string()
    .nullable()
    .optional()
    .describe('Composite sub-field, e.g. amountMicros, addressCity, firstName'),
  relationTargetFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Relation filters only: field of the related record to filter on',
    ),
  filterGroupId: z
    .string()
    .nullable()
    .optional()
    .describe(
      'id of a group in filterGroups; omit for a top-level filter (top-level filters combine with AND)',
    ),
});

const widgetViewFilterGroupInputSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .describe(
      'Existing group id from get_page_layout_widget, or a new key such as "g1"',
    ),
  logicalOperator: z.enum(ViewFilterGroupLogicalOperator),
  parentFilterGroupId: z
    .string()
    .nullable()
    .optional()
    .describe('id of the top-level group; omit for the top-level group'),
});

export const updatePageLayoutWidgetViewInputSchema = z
  .object({
    widgetId: z
      .uuid()
      .describe(
        'Widget id from list_record_page_layouts (record pages) or get_dashboard (dashboards)',
      ),
    layout: z
      .enum(RECORD_TABLE_WIDGET_LAYOUTS)
      .optional()
      .describe('Edit Layout "Layout" of the embedded view'),
    mainGroupByFieldName: z
      .string()
      .trim()
      .min(1)
      .nullable()
      .optional()
      .describe(
        'Edit Layout "Group by": active SELECT field of view.objectName; null = None (not allowed on KANBAN); not available on CALENDAR',
      ),
    shouldHideEmptyGroups: z
      .boolean()
      .optional()
      .describe('Edit Layout "Hide empty groups"; needs a group-by field'),
    calendarFieldName: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe(
        'Edit Layout "Date field", CALENDAR only: DATE or DATE_TIME field of view.objectName',
      ),
    calendarLayout: z
      .enum([
        ViewCalendarLayout.DAY,
        ViewCalendarLayout.WEEK,
        ViewCalendarLayout.MONTH,
      ])
      .optional()
      .describe(
        'Edit Layout "Calendar view", CALENDAR only; omitted keeps the current layout (MONTH if the view has none)',
      ),
    filters: z
      .array(widgetViewFilterInputSchema)
      .optional()
      .describe(
        'Edit Layout "Filter": complete filter set: REPLACES all filters and filter groups; [] clears them. The filter scoping the widget to the open record is kept automatically. Values: SELECT ["OPTION"], RELATION {"selectedRecordIds":[...]}, "" for IS_EMPTY/IS_NOT_EMPTY',
      ),
    filterGroups: z
      .array(widgetViewFilterGroupInputSchema)
      .optional()
      .describe(
        'Groups used by filters[].filterGroupId; only read together with filters; at most one top-level group and one nesting level',
      ),
  })
  .strict();
