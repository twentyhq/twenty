import { ViewCalendarLayout } from 'twenty-shared/types';
import { z } from 'zod';

import { RECORD_TABLE_WIDGET_LAYOUTS } from 'src/engine/metadata-modules/page-layout/tools/constants/record-table-widget-layouts.constant';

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
  })
  .strict();
