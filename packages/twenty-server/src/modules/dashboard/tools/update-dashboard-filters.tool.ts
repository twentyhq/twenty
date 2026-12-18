import { ToolCategory } from 'twenty-shared/ai';
import { PAGE_LAYOUT_FILTER_TYPES } from 'twenty-shared/constants';
import { FeatureFlagKey, ViewFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { PageLayoutFilterException } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { PageLayoutUpdateService } from 'src/engine/metadata-modules/page-layout/services/page-layout-update.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import {
  getFieldMetadataIdOrThrow,
  getObjectMetadataId,
} from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-field-names-to-metadata-ids.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

const bindingSchema = z.strictObject({
  widgetId: z.uuid().describe('The chart widget this filter applies to'),
  fieldName: z
    .string()
    .optional()
    .describe("Field on the widget's object that the filter filters"),
  fieldMetadataId: z
    .uuid()
    .optional()
    .describe('UUID alternative to fieldName'),
  relationTargetFieldName: z
    .string()
    .optional()
    .describe(
      'For a relation field, a field on the related object to filter instead (e.g. company → employees)',
    ),
  relationTargetFieldMetadataId: z
    .uuid()
    .optional()
    .describe('UUID alternative to relationTargetFieldName'),
  subFieldName: z
    .string()
    .optional()
    .describe('Sub-field of a composite field (e.g. amountMicros)'),
});

const filterSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe('ID of an existing filter to keep or edit. Omit to add one.'),
  label: z.string().min(1).describe('Label shown on the dashboard'),
  type: z.enum(PAGE_LAYOUT_FILTER_TYPES),
  sourceObjectName: z
    .string()
    .optional()
    .describe('SELECT only: object of the select field the options come from'),
  sourceFieldName: z
    .string()
    .optional()
    .describe(
      'SELECT only: select or multi-select field the options come from',
    ),
  sourceFieldMetadataId: z
    .uuid()
    .optional()
    .describe(
      'SELECT only: UUID alternative to sourceObjectName + sourceFieldName',
    ),
  targetObjectName: z
    .string()
    .optional()
    .describe('RELATION only: object whose records the filter picks'),
  targetObjectMetadataId: z
    .uuid()
    .optional()
    .describe('RELATION only: UUID alternative to targetObjectName'),
  defaultValue: z
    .strictObject({
      operand: z.enum(ViewFilterOperand),
      value: z
        .string()
        .describe(
          'Same format as a view filter value. RELATION: JSON array of record ids. SELECT: JSON array of option values.',
        ),
    })
    .nullable()
    .optional()
    .describe(
      'Value applied when the dashboard opens. Omit to keep it, null to clear it.',
    ),
  bindings: z
    .array(bindingSchema)
    .describe(
      'Widgets the filter applies to, with the field it filters on each',
    ),
});

const updateDashboardFiltersSchema = z.strictObject({
  dashboardId: z.uuid().describe('The UUID of the dashboard'),
  filters: z
    .array(filterSchema)
    .describe(
      'The full list of dashboard filters, in display order. Filters left out are removed.',
    ),
});

type BindingInput = z.infer<typeof bindingSchema>;

@DefineTool({
  name: 'update_dashboard_filters',
  description: `Set the filters shown at the top of a dashboard, which viewers change to filter several widgets at once. This is not a chart's own configuration.filter.

Call get_dashboard first: send every filter you want to keep, with its id, because filters left out are removed. Each filter needs at least one binding, and each binding names a chart widget and the field the filter applies to on that widget's object. Fields can be referenced by name.

Types: DATE, NUMBER, TEXT and BOOLEAN bind to fields of that type. SELECT needs the select field its options come from (sourceObjectName + sourceFieldName) and binds to select fields. RELATION needs targetObjectName and binds to relation fields pointing at that object.`,
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: {
    ...PAGE_LAYOUT_TOOL_ACCESS_POLICY,
    requiredFeatureFlags: [FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED],
  },
  icon: 'IconFilter',
  isDestructive: true,
})
export class UpdateDashboardFiltersTool extends BaseTool<
  typeof updateDashboardFiltersSchema
> {
  readonly inputSchema = updateDashboardFiltersSchema;

  constructor(
    private readonly pageLayoutUpdateService: PageLayoutUpdateService,
    private readonly pageLayoutToolService: PageLayoutToolService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context,
  }: ToolExecuteArgs<
    typeof updateDashboardFiltersSchema
  >): Promise<ToolOutput> {
    try {
      const dashboard =
        await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
          const repo = this.workspaceOrmManager.getRepository('dashboard');

          return repo.findOne({ where: { id: parameters.dashboardId } });
        }, context.authContext);

      if (!isDefined(dashboard) || !isDefined(dashboard.pageLayoutId)) {
        return {
          success: false,
          message: `Dashboard "${parameters.dashboardId}" not found`,
          error: 'DASHBOARD_NOT_FOUND',
        };
      }

      const maps =
        await this.pageLayoutToolService.computePageLayoutIdentifierMaps({
          workspaceId: context.workspaceId,
        });
      const {
        flatPageLayoutTabMaps,
        flatPageLayoutWidgetMaps,
        flatFieldMetadataMaps,
      } =
        await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId: context.workspaceId,
            flatMapsKeys: [
              'flatPageLayoutTabMaps',
              'flatPageLayoutWidgetMaps',
              'flatFieldMetadataMaps',
            ],
          },
        );

      const dashboardTabIds = new Set(
        Object.values(flatPageLayoutTabMaps.byUniversalIdentifier)
          .filter(isDefined)
          .filter((tab) => tab.pageLayoutId === dashboard.pageLayoutId)
          .map((tab) => tab.id),
      );

      const resolveBinding = (binding: BindingInput) => {
        const widget = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: binding.widgetId,
          flatEntityMaps: flatPageLayoutWidgetMaps,
        });

        if (!isDefined(widget)) {
          const dashboardWidgets = Object.values(
            flatPageLayoutWidgetMaps.byUniversalIdentifier,
          )
            .filter(isDefined)
            .filter(
              (candidate) =>
                dashboardTabIds.has(candidate.pageLayoutTabId) &&
                !isDefined(candidate.deletedAt),
            )
            .map((candidate) => `${candidate.id} (${candidate.title})`)
            .join(', ');

          throw new Error(
            `Widget "${binding.widgetId}" not found. This dashboard's widgets: ${dashboardWidgets}`,
          );
        }

        const fieldMetadataId = getFieldMetadataIdOrThrow(
          {
            fieldMetadataId: binding.fieldMetadataId,
            fieldName: binding.fieldName,
            objectMetadataId: widget.objectMetadataId ?? undefined,
            maps,
          },
          'binding field',
        );
        const hasRelationTargetField =
          isDefined(binding.relationTargetFieldMetadataId) ||
          isDefined(binding.relationTargetFieldName);
        const relationTargetObjectMetadataId =
          findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          })?.relationTargetObjectMetadataId ?? undefined;

        return {
          pageLayoutWidgetId: binding.widgetId,
          fieldMetadataId,
          relationTargetFieldMetadataId: hasRelationTargetField
            ? getFieldMetadataIdOrThrow(
                {
                  fieldMetadataId: binding.relationTargetFieldMetadataId,
                  fieldName: binding.relationTargetFieldName,
                  objectMetadataId: relationTargetObjectMetadataId,
                  maps,
                },
                'relation target field',
              )
            : null,
          subFieldName: binding.subFieldName ?? null,
        };
      };

      const filters = parameters.filters.map((filter, position) => {
        const sourceObjectMetadataId = getObjectMetadataId({
          objectMetadataId: undefined,
          objectName: filter.sourceObjectName,
          maps,
        });

        return {
          id: filter.id ?? v4(),
          label: filter.label,
          type: filter.type,
          position,
          fieldMetadataId:
            isDefined(filter.sourceFieldMetadataId) ||
            isDefined(filter.sourceFieldName)
              ? getFieldMetadataIdOrThrow(
                  {
                    fieldMetadataId: filter.sourceFieldMetadataId,
                    fieldName: filter.sourceFieldName,
                    objectMetadataId: sourceObjectMetadataId,
                    maps,
                  },
                  'select source field',
                )
              : null,
          targetObjectMetadataId:
            getObjectMetadataId({
              objectMetadataId: filter.targetObjectMetadataId,
              objectName: filter.targetObjectName,
              maps,
            }) ?? null,
          defaultValue: filter.defaultValue,
          bindings: filter.bindings.map(resolveBinding),
        };
      });

      const updatedFilters =
        await this.pageLayoutUpdateService.updatePageLayoutFilters({
          id: dashboard.pageLayoutId,
          workspaceId: context.workspaceId,
          filters,
        });

      return {
        success: true,
        message: `Dashboard "${dashboard.title}" now has ${updatedFilters.length} filter(s)`,
        result: { filters: updatedFilters },
      };
    } catch (error) {
      const errorMessage =
        error instanceof PageLayoutFilterException
          ? `${error.message}: ${error.userFriendlyMessage.message ?? error.userFriendlyMessage.id}`
          : getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to update dashboard filters: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}
