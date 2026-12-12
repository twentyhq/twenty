import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { VIEW_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/view/constants/view-read-access-policy.constant';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';

const getViewInputSchema = z.strictObject({
  id: z.uuid().describe('ID of the view, from list_views.'),
});

const omitNullValues = <TValue extends Record<string, unknown>>(
  value: TValue,
) =>
  Object.fromEntries(
    Object.entries(value).filter(([, entry]) => isDefined(entry)),
  ) as Partial<TValue>;

const byPosition = (
  first: { position: number },
  second: { position: number },
) => first.position - second.position;

@DefineTool({
  name: 'get_view',
  isReadOnly: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_READ_ACCESS_POLICY,
  description:
    'Get a view with its columns, filters, filter groups, sorts and kanban groups, in the shape upsert_complete_view takes. To edit a view, change the result and send it back to upsert_complete_view.',
})
export class GetViewTool extends BaseTool<typeof getViewInputSchema> {
  readonly inputSchema = getViewInputSchema;

  constructor(
    private readonly viewService: ViewService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof getViewInputSchema>): Promise<ToolOutput> {
    const [view, { flatFieldMetadataMaps, flatObjectMetadataMaps }] =
      await Promise.all([
        this.viewService.findByIdWithRelationsVisibleToCallerOrThrow({
          id: input.id,
          workspaceId,
        }),
        this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps({
          workspaceId,
          flatMapsKeys: ['flatFieldMetadataMaps', 'flatObjectMetadataMaps'],
        }),
      ]);

    const getFieldName = (fieldMetadataId: string | null | undefined) =>
      isDefined(fieldMetadataId)
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          })?.name
        : undefined;

    const fields = (view.viewFields ?? [])
      .filter(({ isCanonical }) => isCanonical)
      .sort(byPosition)
      .map((viewField) =>
        omitNullValues({
          fieldName: getFieldName(viewField.fieldMetadataId),
          isVisible: viewField.isVisible,
          size: viewField.size,
          aggregateOperation: viewField.aggregateOperation,
          label: viewField.label,
        }),
      );

    const filterGroups = (view.viewFilterGroups ?? []).map((filterGroup) =>
      omitNullValues({
        id: filterGroup.id,
        logicalOperator: filterGroup.logicalOperator,
        parentFilterGroupId: filterGroup.parentViewFilterGroupId,
      }),
    );

    const filters = (view.viewFilters ?? []).map((viewFilter) =>
      omitNullValues({
        fieldName: getFieldName(viewFilter.fieldMetadataId),
        operand: viewFilter.operand,
        value: viewFilter.value,
        subFieldName: viewFilter.subFieldName,
        filterGroupId: viewFilter.viewFilterGroupId,
      }),
    );

    const sorts = (view.viewSorts ?? []).map((viewSort) =>
      omitNullValues({
        fieldName: getFieldName(viewSort.fieldMetadataId),
        direction: viewSort.direction,
        subFieldName: viewSort.subFieldName,
      }),
    );

    const viewGroups = [...(view.viewGroups ?? [])]
      .sort(byPosition)
      .map(({ fieldValue, isVisible }) => ({ fieldValue, isVisible }));

    return {
      success: true,
      message: `View "${view.name}"`,
      result: {
        ...omitNullValues({
          id: view.id,
          objectName: findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: view.objectMetadataId,
            flatEntityMaps: flatObjectMetadataMaps,
          })?.nameSingular,
          name: view.name,
          icon: view.icon,
          type: view.type,
          isPrivate: view.isPrivate,
          mainGroupByFieldName: getFieldName(view.mainGroupByFieldMetadataId),
          kanbanAggregateOperation: view.kanbanAggregateOperation,
          kanbanAggregateOperationFieldName: getFieldName(
            view.kanbanAggregateOperationFieldMetadataId,
          ),
          calendarLayout: view.calendarLayout,
          calendarFieldName: getFieldName(view.calendarFieldMetadataId),
          calendarEndFieldName: getFieldName(view.calendarEndFieldMetadataId),
        }),
        fields,
        filterGroups,
        filters,
        sorts,
        ...(viewGroups.length > 0 && { viewGroups }),
      },
    };
  }
}
