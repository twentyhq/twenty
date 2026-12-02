import { ViewCalendarLayout } from 'twenty-shared/types';
import { z } from 'zod';

import { RECORD_TABLE_WIDGET_LAYOUTS } from 'src/engine/metadata-modules/page-layout/tools/constants/record-table-widget-layouts.constant';

const widgetViewFieldInputSchema = z.object({
  fieldName: z.string().trim().min(1).describe('Field name on view.objectName'),
  isVisible: z
    .boolean()
    .optional()
    .describe(
      'false keeps the field hidden at this position; defaults to true',
    ),
  size: z
    .number()
    .int()
    .nonnegative()
    .optional()
    .describe('Column width in px; omit to keep the current width'),
  extraColumnId: z
    .string()
    .uuid()
    .optional()
    .describe(
      'Keep as returned by get_page_layout_widget on an extra column; omit on regular fields',
    ),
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
    fields: z
      .array(widgetViewFieldInputSchema)
      .optional()
      .describe(
        'Edit Layout "Fields": complete field list in display order: send view.fields from get_page_layout_widget, reordered or with isVisible toggled. Fields and extra columns left out are hidden (never deleted); to hide one, send the whole list with isVisible:false on it. Column totals, relation targets and scopes are kept as they are, and new extra columns are added by the user in Edit Layout. The record name field always stays first and visible. Omit to leave fields untouched',
      ),
  })
  .strict();
