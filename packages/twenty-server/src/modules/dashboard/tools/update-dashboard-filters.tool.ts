import { ToolCategory } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';
import { type z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { reconstructFlatPageLayoutWithTabsAndWidgets } from 'src/engine/metadata-modules/flat-page-layout/utils/reconstruct-flat-page-layout-with-tabs-and-widgets.util';
import {
  PageLayoutFilterException,
  PageLayoutFilterExceptionCode,
} from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { PageLayoutUpdateService } from 'src/engine/metadata-modules/page-layout/services/page-layout-update.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import {
  getFieldMetadataIdOrThrow,
  getObjectMetadataId,
} from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-field-names-to-metadata-ids.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import {
  dashboardFilterBindingSchema,
  updateDashboardFiltersSchema,
} from 'src/modules/dashboard/tools/schemas/dashboard-filter.schema';

type DashboardFilterBindingInput = z.infer<typeof dashboardFilterBindingSchema>;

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
          const dashboardRepository =
            this.workspaceOrmManager.getRepository('dashboard');

          return dashboardRepository.findOne({
            where: { id: parameters.dashboardId },
          });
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
        flatPageLayoutMaps,
        flatPageLayoutTabMaps,
        flatPageLayoutWidgetMaps,
        flatFieldMetadataMaps,
      } =
        await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId: context.workspaceId,
            flatMapsKeys: [
              'flatPageLayoutMaps',
              'flatPageLayoutTabMaps',
              'flatPageLayoutWidgetMaps',
              'flatFieldMetadataMaps',
            ],
          },
        );

      const pageLayout = findFlatEntityByIdInFlatEntityMapsOrThrow({
        flatEntityId: dashboard.pageLayoutId,
        flatEntityMaps: flatPageLayoutMaps,
      });
      const dashboardWidgets = reconstructFlatPageLayoutWithTabsAndWidgets({
        layout: pageLayout,
        flatPageLayoutTabMaps,
        flatPageLayoutWidgetMaps,
      }).tabs.flatMap((tab) => tab.widgets);
      const dashboardWidgetById = new Map(
        dashboardWidgets.map((widget) => [widget.id.toLowerCase(), widget]),
      );

      const resolveBindingOrThrow = (binding: DashboardFilterBindingInput) => {
        const widget = dashboardWidgetById.get(binding.widgetId.toLowerCase());

        if (!isDefined(widget)) {
          const dashboardWidgetList = dashboardWidgets
            .map(({ id, title }) => `${id} (${title})`)
            .join(', ');

          throw new PageLayoutFilterException({
            message: `Widget "${binding.widgetId}" not found on this dashboard. This dashboard's widgets: ${dashboardWidgetList}`,
            code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
          });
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
          bindings: filter.bindings.map(resolveBindingOrThrow),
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
