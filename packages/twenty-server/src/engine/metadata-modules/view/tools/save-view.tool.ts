import { ToolCategory } from 'twenty-shared/ai';
import { isDefined, isRecordTableWidgetViewType } from 'twenty-shared/utils';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY } from 'src/engine/metadata-modules/view/constants/view-write-by-visibility-access-policy.constant';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import {
  type SaveViewFieldInput,
  saveViewInputSchema,
} from 'src/engine/metadata-modules/view/tools/schemas/save-view-input.schema';
import { CompleteViewUpsertService } from 'src/engine/metadata-modules/view/tools/services/complete-view-upsert.service';
import { ViewToolIdentifierService } from 'src/engine/metadata-modules/view/tools/services/view-tool-identifier.service';
import { isSaveViewInputEditableWithLayouts } from 'src/engine/metadata-modules/view/tools/utils/is-save-view-input-editable-with-layouts.util';
import { ViewToolOutputService } from 'src/engine/metadata-modules/view/tools/services/view-tool-output.service';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';

@DefineTool({
  name: 'save_view',
  isDestructive: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY,
  description: `Create or update a view with its columns, filters, filter groups, sorts and groups, in one call. Returns the view as get_view does.

Omit "id" to create a view (objectName required); give "id" to update one, including the view behind a dashboard or record page widget. Omitted settings are kept; null clears a nullable one.

fields, filters (with filterGroups), sorts and groups each describe the FULL set: entries matching an existing one (same field; for groups, same fieldValue) are updated in place, the rest created, unlisted ones removed (unlisted groups are hidden). [] clears a kind; omitting the key leaves it untouched. To edit a view, call get_view, change what you need and send it back.

Reference fields by name (fieldName, e.g. "amount"). For "A OR B", add filterGroups [{ id: "or-1", logicalOperator: "OR" }] and set filterGroupId: "or-1" on both filters.

Types: TABLE (default), LIST, KANBAN (needs mainGroupByFieldName, a SELECT field), CALENDAR (needs calendarFieldName and calendarLayout).`,
})
export class SaveViewTool extends BaseTool<typeof saveViewInputSchema> {
  readonly inputSchema = saveViewInputSchema;

  constructor(
    private readonly completeViewUpsertService: CompleteViewUpsertService,
    private readonly viewAccessService: ViewAccessService,
    private readonly viewToolIdentifierService: ViewToolIdentifierService,
    private readonly viewToolOutputService: ViewToolOutputService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof saveViewInputSchema>): Promise<ToolOutput> {
    const existingView = isDefined(input.id)
      ? await this.viewAccessService.findModifiableViewOrThrow({
          viewId: input.id,
          authContext,
          isLayoutsPermissionEnoughForWidgetView:
            isSaveViewInputEditableWithLayouts(input),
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

    if (
      isDefined(existingView) &&
      isDefined(input.type) &&
      isRecordTableWidgetViewType(existingView.type) !==
        isRecordTableWidgetViewType(input.type)
    ) {
      throw new ViewException(
        'A widget view keeps a *_WIDGET type, and other views cannot take one.',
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
    } = await this.viewToolIdentifierService.resolveSaveViewIdentifiersOrThrow({
      input,
      existingView,
      workspaceId,
    });

    const resolveReferences = (reference: {
      fieldName?: string;
      fieldMetadataId?: string;
      relationTargetFieldName?: string;
      relationTargetFieldMetadataId?: string;
    }) =>
      this.viewToolIdentifierService.resolveViewFieldReferencesOrThrow({
        workspaceId,
        objectMetadataId,
        viewField: reference,
      });

    const fields = isDefined(input.fields)
      ? await Promise.all(
          input.fields.map((field) =>
            this.resolveField({ field, workspaceId, objectMetadataId }),
          ),
        )
      : undefined;

    const filters = isDefined(input.filters)
      ? await Promise.all(
          input.filters.map(async (filter) => ({
            ...(await resolveReferences(filter)),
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
            ...(await resolveReferences(sort)),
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
      settings: {
        name: input.name,
        icon: input.icon,
        type: input.type,
        isPrivate: input.isPrivate,
        mainGroupByFieldMetadataId,
        shouldHideEmptyGroups: input.shouldHideEmptyGroups,
        kanbanAggregateOperation: input.kanbanAggregateOperation,
        kanbanAggregateOperationFieldMetadataId,
        calendarLayout: input.calendarLayout,
        calendarFieldMetadataId,
        calendarEndFieldMetadataId,
      },
      fields,
      filterGroups: input.filterGroups,
      filters,
      sorts,
      viewGroups: input.groups,
    });

    return {
      success: true,
      message: `View "${view.name}" saved`,
      result: await this.viewToolOutputService.toSaveViewShape({
        view,
        workspaceId,
      }),
    };
  }

  private async resolveField({
    field,
    workspaceId,
    objectMetadataId,
  }: {
    field: SaveViewFieldInput;
    workspaceId: string;
    objectMetadataId: string;
  }) {
    const references =
      await this.viewToolIdentifierService.resolveViewFieldReferencesOrThrow({
        workspaceId,
        objectMetadataId,
        viewField: field,
      });

    const relationScope = isDefined(field.relationScope)
      ? await this.viewToolIdentifierService.resolveRelationScopeOrThrow({
          workspaceId,
          relationFieldMetadataId: references.fieldMetadataId,
          relationScope: field.relationScope,
        })
      : field.relationScope;

    return {
      ...references,
      isCanonical: field.isCanonical,
      relationScope,
      isVisible: field.isVisible,
      size: field.size,
      aggregateOperation: field.aggregateOperation,
      label: field.label,
    };
  }
}
