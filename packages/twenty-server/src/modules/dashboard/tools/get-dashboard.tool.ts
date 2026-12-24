import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { WidgetType } from 'twenty-shared/types';
import { findActiveFlatFieldMetadataById } from 'src/engine/metadata-modules/page-layout-widget/utils/find-active-flat-field-metadata-by-id.util';
import { isChartReferencingFieldInConfiguration } from 'src/engine/metadata-modules/page-layout-widget/utils/is-chart-referencing-field-in-configuration.util';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildResolvedGroupBy } from 'src/engine/metadata-modules/page-layout/tools/utils/build-resolved-group-by.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';

const getDashboardSchema = z.strictObject({
  id: z.string().uuid().describe('The UUID of the dashboard to fetch'),
});

@DefineTool({
  name: 'get_dashboard',
  description: `Get a dashboard with its widget count and full layout. Check every tab for widget IDs, titles, types, backing object names when available, and current configurations.`,
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
  isReadOnly: true,
})
export class GetDashboardTool extends BaseTool<typeof getDashboardSchema> {
  readonly inputSchema = getDashboardSchema;

  constructor(
    private readonly pageLayoutService: PageLayoutService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context,
  }: ToolExecuteArgs<typeof getDashboardSchema>): Promise<ToolOutput> {
    try {
      const { flatFieldMetadataMaps, flatObjectMetadataMaps } =
        await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
          {
            workspaceId: context.workspaceId,
            flatMapsKeys: ['flatFieldMetadataMaps', 'flatObjectMetadataMaps'],
          },
        );

      const allFields = Object.values(
        flatFieldMetadataMaps.byUniversalIdentifier,
      )
        .filter(isDefined)
        .filter((field) =>
          resolveEffectiveFlatEntityProperty({
            metadataName: 'fieldMetadata',
            flatEntity: field,
            property: 'isActive',
          }),
        );

      const fieldsByObjectId = new Map<string, FlatFieldMetadata[]>();

      allFields.forEach((field) => {
        const existing = fieldsByObjectId.get(field.objectMetadataId) ?? [];

        existing.push(field);
        fieldsByObjectId.set(field.objectMetadataId, existing);
      });

      const buildResolvedGroupByForConfiguration = ({
        fieldId,
        subFieldName,
      }: {
        fieldId?: string | null;
        subFieldName?: string | null;
      }) =>
        buildResolvedGroupBy({
          fieldId,
          subFieldName,
          flatFieldMetadataMaps,
          fieldsByObjectId,
          allFields,
        });

      const dashboard =
        await this.workspaceOrmManager.executeInWorkspaceContext(async () => {
          const repo = this.workspaceOrmManager.getRepository('dashboard');

          return repo.findOne({ where: { id: parameters.id } });
        }, context.authContext);

      if (!isDefined(dashboard)) {
        return {
          success: false,
          message: `Dashboard "${parameters.id}" not found`,
          error: 'DASHBOARD_NOT_FOUND',
        };
      }

      if (!isDefined(dashboard.pageLayoutId)) {
        return {
          success: false,
          message: `Dashboard "${dashboard.title}" has no page layout`,
          error: 'PAGE_LAYOUT_NOT_FOUND',
        };
      }

      const pageLayout = await this.pageLayoutService.findByIdOrThrow({
        id: dashboard.pageLayoutId,
        workspaceId: context.workspaceId,
      });

      const tabs =
        pageLayout.tabs?.map((tab) => ({
          id: tab.id,
          title: tab.title,
          icon: tab.icon,
          position: tab.position,
          layoutMode: tab.layoutMode,
          isActive: tab.isActive,
          widgets:
            tab.widgets?.map((widget) => {
              const widgetDetails = {
                id: widget.id,
                title: widget.title,
                type: widget.type,
                position: widget.position,
                objectMetadataId: widget.objectMetadataId,
                objectName: findFlatEntityByIdInFlatEntityMaps({
                  flatEntityId: widget.objectMetadataId ?? undefined,
                  flatEntityMaps: flatObjectMetadataMaps,
                })?.nameSingular,
              };

              if (
                widget.type !== WidgetType.GRAPH ||
                !isChartReferencingFieldInConfiguration(widget.configuration)
              ) {
                return {
                  ...widgetDetails,
                  configuration: widget.configuration,
                };
              }

              const configuration = widget.configuration;
              const resolved: Record<string, unknown> = {};

              const aggregateField = findActiveFlatFieldMetadataById(
                configuration.aggregateFieldMetadataId,
                flatFieldMetadataMaps,
              );

              if (isDefined(aggregateField)) {
                resolved.aggregateField = {
                  fieldName: aggregateField.name,
                  fieldType: aggregateField.type,
                  fieldLabel: aggregateField.label ?? aggregateField.name,
                };
              }

              switch (configuration.configurationType) {
                case WidgetConfigurationType.BAR_CHART:
                case WidgetConfigurationType.LINE_CHART: {
                  const primaryResolved = buildResolvedGroupByForConfiguration({
                    fieldId: configuration.primaryAxisGroupByFieldMetadataId,
                    subFieldName: configuration.primaryAxisGroupBySubFieldName,
                  });
                  const secondaryResolved =
                    buildResolvedGroupByForConfiguration({
                      fieldId:
                        configuration.secondaryAxisGroupByFieldMetadataId,
                      subFieldName:
                        configuration.secondaryAxisGroupBySubFieldName,
                    });

                  if (isDefined(primaryResolved)) {
                    resolved.primaryAxisGroupBy = primaryResolved;
                  }
                  if (isDefined(secondaryResolved)) {
                    resolved.secondaryAxisGroupBy = secondaryResolved;
                  }
                  break;
                }
                case WidgetConfigurationType.PIE_CHART: {
                  const groupByResolved = buildResolvedGroupByForConfiguration({
                    fieldId: configuration.groupByFieldMetadataId,
                    subFieldName: configuration.groupBySubFieldName,
                  });

                  if (isDefined(groupByResolved)) {
                    resolved.groupBy = groupByResolved;
                  }
                  break;
                }
                case WidgetConfigurationType.AGGREGATE_CHART:
                default:
                  break;
              }

              const enrichedConfiguration = {
                ...configuration,
                _resolved:
                  Object.keys(resolved).length > 0 ? resolved : undefined,
              };

              return {
                ...widgetDetails,
                configuration: enrichedConfiguration,
              };
            }) ?? [],
        })) ?? [];

      return {
        success: true,
        message: `Retrieved dashboard "${dashboard.title}" with ${tabs.length} tab(s)`,
        result: {
          dashboard: {
            id: dashboard.id,
            title: dashboard.title,
            pageLayoutId: dashboard.pageLayoutId,
            widgetCount: tabs.reduce(
              (count, tab) => count + tab.widgets.length,
              0,
            ),
            createdAt: dashboard.createdAt,
            updatedAt: dashboard.updatedAt,
          },
          widgetSummary: tabs.map((tab) => ({
            tab: tab.title,
            widgets: tab.widgets.map(({ title, type, objectName }) => ({
              title,
              type,
              objectName,
            })),
          })),
          layout: { id: pageLayout.id, name: pageLayout.name, tabs },
        },
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      return {
        success: false,
        message: `Failed to get dashboard: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}
