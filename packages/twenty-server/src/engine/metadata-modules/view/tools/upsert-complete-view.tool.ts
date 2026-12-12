import { ToolCategory } from 'twenty-shared/ai';
import {
  AggregateOperations,
  ViewCalendarLayout,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewSortDirection,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY } from 'src/engine/metadata-modules/view/constants/view-write-by-visibility-access-policy.constant';
import { CREATABLE_VIEW_TYPES } from 'src/engine/metadata-modules/view/tools/constants/creatable-view-types.constant';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { CompleteViewUpsertService } from 'src/engine/metadata-modules/view/tools/services/complete-view-upsert.service';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';

const fieldReferenceShape = {
  fieldName: z
    .string()
    .optional()
    .describe(
      'Field name (e.g. "amount", "stage"). Resolved to a UUID server-side. Provide this or fieldMetadataId.',
    ),
  fieldMetadataId: z
    .uuid()
    .optional()
    .describe(
      'Field UUID. Alternative to fieldName; takes precedence when both are given.',
    ),
};

const upsertCompleteViewFieldSchema = z.strictObject({
  ...fieldReferenceShape,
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

const upsertCompleteViewFilterGroupSchema = z.strictObject({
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

const upsertCompleteViewFilterSchema = z.strictObject({
  ...fieldReferenceShape,
  operand: z
    .enum(ViewFilterOperand)
    .describe(
      'Filter operator. Must be valid for the field type (e.g. SELECT: IS, IS_NOT; CURRENCY: GREATER_THAN_OR_EQUAL, LESS_THAN_OR_EQUAL; TEXT: CONTAINS).',
    ),
  value: z
    .union([
      z.string(),
      z.number(),
      z.boolean(),
      z.array(z.string()),
      z.record(z.string(), z.unknown()),
    ])
    .describe(
      'Filter value. Array of option values for SELECT/MULTI_SELECT (e.g. ["WON"]), number for NUMBER/CURRENCY, "" for IS_EMPTY/IS_NOT_EMPTY.',
    ),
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
});

const upsertCompleteViewSortSchema = z.strictObject({
  ...fieldReferenceShape,
  direction: z
    .enum(ViewSortDirection)
    .optional()
    .default(ViewSortDirection.ASC)
    .describe('Sort direction: ASC or DESC. Defaults to ASC.'),
  subFieldName: z
    .string()
    .optional()
    .describe('Sub-field to sort a composite field by (e.g. "amountMicros").'),
});

const upsertCompleteViewGroupSchema = z.strictObject({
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

const upsertCompleteViewInputSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe('View ID to update. Omit to create a new view.'),
  objectName: z
    .string()
    .optional()
    .describe(
      'Object this view is for, singular or plural (e.g. "opportunity"). Required when creating (no id); ignored when id is given.',
    ),
  name: z.string().optional().describe('View name'),
  icon: z.string().optional().describe('Icon identifier (e.g. "IconList")'),
  type: z
    .enum(CREATABLE_VIEW_TYPES)
    .optional()
    .describe(
      'View type. Defaults to TABLE on create. Use the *_WIDGET variants for views backing a dashboard widget so they stay out of record index view pickers.',
    ),
  isPrivate: z
    .boolean()
    .optional()
    .describe(
      'Whether the view is private to its creator. Set only when creating; on update it must match the current value. Defaults to false on create, which is almost always the best fit: the view is visible to everyone, as REQUIRED for any view backing a dashboard widget. Only set true for a personal view a specific user explicitly asked for, AND only when a user identity is available. A private view created without a creator is invisible to everyone (its dashboard widget renders blank), so never make widget-backing views private.',
    ),
  mainGroupByFieldName: z
    .string()
    .optional()
    .describe(
      'Field name to group by (required for KANBAN, must be a SELECT field, e.g. "stage").',
    ),
  kanbanAggregateOperation: z
    .enum(AggregateOperations)
    .optional()
    .describe('Aggregate operation for kanban columns (e.g. "SUM", "COUNT").'),
  kanbanAggregateOperationFieldName: z
    .string()
    .optional()
    .describe('Field name for the kanban aggregate operation (e.g. "amount").'),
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
      'Date field name for the calendar (required for CALENDAR, must be DATE or DATE_TIME).',
    ),
  calendarEndFieldName: z
    .string()
    .optional()
    .describe(
      'Optional end date field name for the calendar. It must match the type of calendarFieldName.',
    ),
  fields: z
    .array(upsertCompleteViewFieldSchema)
    .optional()
    .describe(
      'All the columns, in display order. Listed columns are updated in place, unlisted ones removed; [] clears them; omit to leave them untouched.',
    ),
  filterGroups: z
    .array(upsertCompleteViewFilterGroupSchema)
    .optional()
    .describe(
      'AND/OR/NOT groups the filters belong to, for conditions like "A OR B". Send together with filters; unlisted groups are removed.',
    ),
  filters: z
    .array(upsertCompleteViewFilterSchema)
    .optional()
    .describe(
      'All the filters. Listed filters are updated in place, unlisted ones removed; [] clears them; omit to leave filters and filter groups untouched. Sending filters without filterGroups removes the groups. On a widget view, filters on the open record are kept.',
    ),
  sorts: z
    .array(upsertCompleteViewSortSchema)
    .optional()
    .describe(
      'All the sorts, in priority order. Listed sorts are updated in place, unlisted ones removed; [] clears them; omit to leave them untouched.',
    ),
  viewGroups: z
    .array(upsertCompleteViewGroupSchema)
    .optional()
    .describe(
      'Kanban columns (or table groups) of a grouped view, in display order. Groups not listed are hidden after the listed ones; omit to leave them untouched.',
    ),
});

@DefineTool({
  name: 'upsert_complete_view',
  isDestructive: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY,
  description: `Create or update a complete view — the view plus its fields (columns), filters, filter groups, sorts and kanban groups — in a single call.

IDENTITY: Omit "id" to CREATE a new view (requires objectName). Provide "id" to UPDATE an existing view.

FIELD REFERENCES: In fields/filters/sorts you can reference a field by NAME (fieldName, e.g. "amount") or by UUID (fieldMetadataId). Names are resolved server-side, so you usually do NOT need list_fields first. UUID wins when both are given.

DECLARATIVE CHILDREN: fields, filters (with filterGroups), sorts and viewGroups each describe the FULL desired set.
- Entries matching an existing one (same field; for viewGroups, same fieldValue) are updated in place, so column aggregates, labels and groups survive; the rest are created. Unlisted entries are removed (unlisted viewGroups are hidden).
- An empty array [] clears that kind. Omitting the key leaves it untouched.
To edit a view, call get_view, change what you need and send it back.

FILTER GROUPS: for "A OR B", add a filterGroups entry { id: "or-1", logicalOperator: "OR" } and set filterGroupId: "or-1" on both filters.

VIEW TYPES: TABLE (default), LIST, KANBAN (requires mainGroupByFieldName, a SELECT field), CALENDAR (requires calendarFieldName + calendarLayout). Type, grouping and calendar settings can be changed on update too.`,
})
export class UpsertCompleteViewTool extends BaseTool<
  typeof upsertCompleteViewInputSchema
> {
  readonly inputSchema = upsertCompleteViewInputSchema;

  constructor(
    private readonly completeViewUpsertService: CompleteViewUpsertService,
    private readonly viewAccessService: ViewAccessService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<
    typeof upsertCompleteViewInputSchema
  >): Promise<ToolOutput> {
    const existingView = isDefined(input.id)
      ? await this.viewAccessService.findModifiableViewOrThrow({
          viewId: input.id,
          authContext,
        })
      : undefined;

    if (
      isDefined(existingView) &&
      isDefined(input.isPrivate) &&
      input.isPrivate !== existingView.isPrivate
    ) {
      throw new ViewException(
        'isPrivate can only be set when creating a view.',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    if (!isDefined(existingView)) {
      await this.viewAccessService.canUserCreateView({
        isPrivate: input.isPrivate ?? false,
        authContext,
      });
    }

    const {
      existingViewId,
      objectMetadataId,
      mainGroupByFieldMetadataId,
      kanbanAggregateOperationFieldMetadataId,
      calendarFieldMetadataId,
      calendarEndFieldMetadataId,
    } =
      await this.viewToolIdentifierService.resolveUpsertCompleteViewIdentifiersOrThrow(
        { input, existingView, workspaceId },
      );

    const fields = isDefined(input.fields)
      ? await Promise.all(
          input.fields.map(async (field) => ({
            fieldMetadataId:
              await this.viewToolIdentifierService.getFieldMetadataIdOrThrow({
                workspaceId,
                objectMetadataId,
                reference: field,
              }),
            isVisible: field.isVisible,
            size: field.size,
            aggregateOperation: field.aggregateOperation,
            label: field.label,
          })),
        )
      : undefined;

    const filters = isDefined(input.filters)
      ? await Promise.all(
          input.filters.map(async (filter) => ({
            fieldMetadataId:
              await this.viewToolIdentifierService.getFieldMetadataIdOrThrow({
                workspaceId,
                objectMetadataId,
                reference: filter,
              }),
            operand: filter.operand,
            value: filter.value,
            subFieldName: filter.subFieldName,
            filterGroupId: filter.filterGroupId,
          })),
        )
      : undefined;

    const sorts = isDefined(input.sorts)
      ? await Promise.all(
          input.sorts.map(async (sort) => ({
            fieldMetadataId:
              await this.viewToolIdentifierService.getFieldMetadataIdOrThrow({
                workspaceId,
                objectMetadataId,
                reference: sort,
              }),
            direction: sort.direction,
            subFieldName: sort.subFieldName,
          })),
        )
      : undefined;

    const view = await this.completeViewUpsertService.upsertCompleteView({
      workspaceId,
      authContext,
      existingViewId,
      objectMetadataId,
      name: input.name,
      icon: input.icon,
      type: input.type,
      isPrivate: input.isPrivate,
      mainGroupByFieldMetadataId,
      kanbanAggregateOperation: input.kanbanAggregateOperation,
      kanbanAggregateOperationFieldMetadataId,
      calendarLayout: input.calendarLayout,
      calendarFieldMetadataId,
      calendarEndFieldMetadataId,
      fields,
      filterGroups: input.filterGroups,
      filters,
      sorts,
      viewGroups: input.viewGroups,
    });

    return {
      success: true,
      message: `View "${view.name}" saved`,
      result: {
        id: view.id,
        name: view.name,
        objectMetadataId,
        type: view.type,
        icon: view.icon,
        isPrivate: view.isPrivate,
        fieldCount: view.viewFields?.length ?? 0,
        filterCount: view.viewFilters?.length ?? 0,
        filterGroupCount: view.viewFilterGroups?.length ?? 0,
        sortCount: view.viewSorts?.length ?? 0,
        visibleViewGroupCount:
          view.viewGroups?.filter(({ isVisible }) => isVisible).length ?? 0,
      },
    };
  }
}
