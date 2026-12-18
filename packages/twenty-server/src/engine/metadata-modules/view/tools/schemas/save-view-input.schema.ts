import { QUERY_MAX_RECORDS_FROM_RELATION } from 'twenty-shared/constants';
import {
  AggregateOperations,
  ViewCalendarLayout,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-shared/types';
import { z } from 'zod';

import { fieldReferenceSchema } from 'src/engine/core-modules/tool-provider/utils/field-reference-schema.util';
import { CREATABLE_VIEW_TYPES } from 'src/engine/metadata-modules/view/tools/constants/creatable-view-types.constant';

const relationTargetFieldReferenceShape = (description: string) =>
  fieldReferenceSchema({ prefix: 'relationTarget', description });

const filterValueSchema = z
  .union([
    z.string(),
    z.number(),
    z.boolean(),
    z.array(z.string()),
    z.record(z.string(), z.unknown()),
  ])
  .describe(
    'Filter value. Array of option values for SELECT/MULTI_SELECT (e.g. ["WON"]), number for NUMBER/CURRENCY, "" for IS_EMPTY/IS_NOT_EMPTY.',
  );

const filterGroupSchema = z.strictObject({
  id: z
    .string()
    .describe(
      'An existing filter group id (from get_view) to keep it, or any new key (e.g. "or-1") to create a group.',
    ),
  logicalOperator: z
    .enum(ViewFilterGroupLogicalOperator)
    .describe('How the filters and sub-groups inside combine: AND, OR or NOT.'),
  parentFilterGroupId: z
    .string()
    .optional()
    .describe(
      'id of the group this one is nested in. Omit for the top-level group.',
    ),
});

const filterShape = {
  operand: z
    .enum(ViewFilterOperand)
    .describe(
      'Filter operator. Must be valid for the field type (e.g. SELECT: IS, IS_NOT; CURRENCY: GREATER_THAN_OR_EQUAL, LESS_THAN_OR_EQUAL; TEXT: CONTAINS).',
    ),
  value: filterValueSchema,
  subFieldName: z
    .string()
    .optional()
    .describe(
      'Required for composite fields (e.g. "amountMicros" for CURRENCY, "addressCity" for ADDRESS, "firstName" for FULL_NAME).',
    ),
  filterGroupId: z
    .string()
    .optional()
    .describe(
      'id of the filterGroups entry this filter belongs to. Omit for a filter ANDed with the others.',
    ),
};

const sortShape = {
  direction: z
    .enum(ViewSortDirection)
    .optional()
    .default(ViewSortDirection.ASC)
    .describe('Sort direction: ASC or DESC. Defaults to ASC.'),
  subFieldName: z
    .string()
    .optional()
    .describe('Sub-field to sort a composite field by (e.g. "amountMicros").'),
};

const RELATED_RECORD_FIELD_DESCRIPTION =
  'When the field is a many-to-one relation, the field of the record it points to (e.g. "name" of the company).';

const relationScopeSchema = z
  .strictObject({
    filters: z
      .array(
        z.strictObject({
          ...fieldReferenceSchema({
            description: 'Field of the related object (e.g. "status").',
          }),
          ...relationTargetFieldReferenceShape(
            RELATED_RECORD_FIELD_DESCRIPTION,
          ),
          ...filterShape,
        }),
      )
      .optional()
      .describe('Filters on the related records.'),
    filterGroups: z
      .array(filterGroupSchema)
      .optional()
      .describe('AND/OR/NOT groups the related-record filters belong to.'),
    sorts: z
      .array(
        z.strictObject({
          ...fieldReferenceSchema({
            description: 'Field of the related object (e.g. "dueAt").',
          }),
          ...relationTargetFieldReferenceShape(
            RELATED_RECORD_FIELD_DESCRIPTION,
          ),
          ...sortShape,
        }),
      )
      .optional()
      .describe('Sorts on the related records, in priority order.'),
    limit: z
      .number()
      .int()
      .min(1)
      .max(QUERY_MAX_RECORDS_FROM_RELATION)
      .optional()
      .describe('How many related records to show.'),
    aggregateOperation: z
      .enum(AggregateOperations)
      .nullable()
      .optional()
      .describe(
        'Show an aggregate of the related records instead of the records. COUNT needs no relationTargetFieldName on the column; SUM, AVG, MIN and MAX need one that supports the operation.',
      ),
  })
  .describe(
    'On an extra column of a one-to-many relation field: which related records it shows (e.g. open tasks sorted by due date, first 1). null removes it, omit to keep it.',
  );

const fieldSchema = z.strictObject({
  ...fieldReferenceSchema({
    description: 'Field the column shows (e.g. "amount").',
  }),
  isCanonical: z
    .boolean()
    .optional()
    .describe(
      "false for an extra column on a field the view already shows, e.g. a field of the related record. Defaults to true: the field's own column.",
    ),
  ...relationTargetFieldReferenceShape(
    'On an extra column of a relation field, the field of the related records to show (e.g. "domainName" of the company). Identifies the extra column together with the field.',
  ),
  relationScope: relationScopeSchema.nullable().optional(),
  isVisible: z
    .boolean()
    .optional()
    .describe(
      'Whether the column is visible. Defaults to true for a new column; omit to keep an existing column as is.',
    ),
  size: z
    .number()
    .int()
    .optional()
    .describe(
      'Column width in pixels. Defaults to 180 for a new column; omit to keep an existing column as is.',
    ),
  aggregateOperation: z
    .enum(AggregateOperations)
    .nullable()
    .optional()
    .describe(
      'Aggregate shown in the column footer (e.g. "SUM"); null removes it, omit to keep it.',
    ),
  label: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Column header shown instead of the field label; null removes it, omit to keep it.',
    ),
});

const filterSchema = z.strictObject({
  ...fieldReferenceSchema({
    description: 'Field to filter on (e.g. "stage").',
  }),
  ...relationTargetFieldReferenceShape(RELATED_RECORD_FIELD_DESCRIPTION),
  ...filterShape,
});

const sortSchema = z.strictObject({
  ...fieldReferenceSchema({ description: 'Field to sort by (e.g. "amount").' }),
  ...relationTargetFieldReferenceShape(RELATED_RECORD_FIELD_DESCRIPTION),
  ...sortShape,
});

const groupSchema = z.strictObject({
  fieldValue: z
    .string()
    .describe(
      'Option value of the group-by field this group shows (e.g. "WON"); "" is the group of records with no value.',
    ),
  isVisible: z
    .boolean()
    .optional()
    .default(true)
    .describe('Whether the group is shown. Defaults to true.'),
});

export const saveViewInputSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe(
      "View to update, from list_views (or a widget's view id, from get_page_layout_widget). Omit to create a view.",
    ),
  objectName: z
    .string()
    .optional()
    .describe(
      'Object this view is for, singular or plural (e.g. "opportunity"). Required when creating; ignored when id is given.',
    ),
  name: z.string().optional().describe('View name'),
  icon: z.string().optional().describe('Icon identifier (e.g. "IconList")'),
  type: z
    .enum(CREATABLE_VIEW_TYPES)
    .optional()
    .describe(
      'View type. Defaults to TABLE on create. Views backing a dashboard or record page widget use the *_WIDGET variants and keep one.',
    ),
  isPrivate: z
    .boolean()
    .optional()
    .describe(
      'Whether the view is private to its creator. Set only when creating; on update it must match the current value. Defaults to false, which is almost always right: only set true for a personal view a user asked for, and never for a view backing a widget (a private view without a creator is invisible to everyone).',
    ),
  mainGroupByFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'Field to group by (required for KANBAN): a SELECT field (e.g. "stage"), or a many-to-one relation (e.g. "company") except on a widget view. null removes the grouping of a table or list.',
    ),
  shouldHideEmptyGroups: z
    .boolean()
    .optional()
    .describe('Whether groups with no records are hidden.'),
  kanbanAggregateOperation: z
    .enum(AggregateOperations)
    .nullable()
    .optional()
    .describe(
      'Aggregate shown on each kanban column (e.g. "SUM"); null removes it.',
    ),
  kanbanAggregateOperationFieldName: z
    .string()
    .nullable()
    .optional()
    .describe('Field the kanban aggregate is computed on (e.g. "amount").'),
  calendarLayout: z
    .enum([
      ViewCalendarLayout.DAY,
      ViewCalendarLayout.WEEK,
      ViewCalendarLayout.MONTH,
    ])
    .optional()
    .describe('Calendar layout (required for CALENDAR).'),
  calendarFieldName: z
    .string()
    .optional()
    .describe(
      'DATE or DATE_TIME field the calendar places records on (required for CALENDAR).',
    ),
  calendarEndFieldName: z
    .string()
    .nullable()
    .optional()
    .describe(
      'End date field, of the same type as calendarFieldName; null removes it.',
    ),
  fields: z
    .array(fieldSchema)
    .optional()
    .describe(
      'All the columns, in display order. Listed columns are updated in place, unlisted ones removed; [] clears them; omit to leave them untouched.',
    ),
  filterGroups: z
    .array(filterGroupSchema)
    .optional()
    .describe(
      'AND/OR/NOT groups the filters belong to, for conditions like "A OR B". Send together with filters; unlisted groups are removed.',
    ),
  filters: z
    .array(filterSchema)
    .optional()
    .describe(
      'All the filters. Listed filters are updated in place, unlisted ones removed; [] clears them; omit to leave filters and filter groups untouched. Sending filters without filterGroups removes the groups. On a widget view, filters on the open record are kept.',
    ),
  sorts: z
    .array(sortSchema)
    .optional()
    .describe(
      'All the sorts, in priority order; unlisted ones are removed, [] clears them, omit to leave them untouched.',
    ),
  groups: z
    .array(groupSchema)
    .optional()
    .describe(
      'Kanban columns (or table groups) of a grouped view, in display order. Groups not listed are hidden after the listed ones; omit to leave them untouched.',
    ),
});

export type SaveViewInput = z.infer<typeof saveViewInputSchema>;

export type SaveViewFieldInput = z.infer<typeof fieldSchema>;

export type SaveViewRelationScopeInput = z.infer<typeof relationScopeSchema>;
