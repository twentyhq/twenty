import { AggregateOperations, ViewCalendarLayout } from 'twenty-shared/types';
import { z } from 'zod';

import { CREATABLE_VIEW_TYPES } from 'src/engine/metadata-modules/view/tools/constants/creatable-view-types.constant';

// Shared by create_view, update_view and upsert_complete_view so a setting one accepts is never dropped by another
export const VIEW_SETTINGS_TOOL_INPUT_SHAPE = {
  name: z.string().optional().describe('View name'),
  icon: z.string().optional().describe('Icon identifier (e.g. "IconList")'),
  type: z
    .enum(CREATABLE_VIEW_TYPES)
    .optional()
    .describe(
      'View type. Use FIELDS_WIDGET for a Fields group on a record page. Use the other *_WIDGET types for embedded record views.',
    ),
  isPrivate: z
    .boolean()
    .optional()
    .describe(
      'Whether the view is private to its creator. Keep false for shared views and for any view backing a dashboard widget. Only set true for a personal view a user explicitly asked for, and only when a user identity is available: a private view without a creator is invisible to everyone.',
    ),
  mainGroupByFieldName: z
    .string()
    .optional()
    .describe(
      'SELECT field to group by (e.g. "stage"). Required for KANBAN; changing it rebuilds the columns.',
    ),
  kanbanAggregateOperation: z
    .enum(AggregateOperations)
    .optional()
    .describe('Aggregate shown on kanban columns (e.g. "SUM", "COUNT").'),
  kanbanAggregateOperationFieldName: z
    .string()
    .optional()
    .describe('Field the kanban aggregate runs on (e.g. "amount").'),
  calendarLayout: z
    .enum([
      ViewCalendarLayout.DAY,
      ViewCalendarLayout.WEEK,
      ViewCalendarLayout.MONTH,
    ])
    .optional()
    .describe('Calendar layout. Required for CALENDAR.'),
  calendarFieldName: z
    .string()
    .optional()
    .describe(
      'DATE or DATE_TIME field placing records on the calendar (e.g. "dueAt"). Required for CALENDAR.',
    ),
  calendarEndFieldName: z
    .string()
    .optional()
    .describe(
      'Optional end date field for the calendar, of the same type as calendarFieldName.',
    ),
};
