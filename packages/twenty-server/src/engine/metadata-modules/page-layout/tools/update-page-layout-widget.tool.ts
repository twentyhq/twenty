import { ToolCategory } from 'twenty-shared/ai';
import { isNonEmptyString, isUndefined } from '@sniptt/guards';
import { isDefined, isEmptyObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { PageLayoutWidgetService } from 'src/engine/metadata-modules/page-layout-widget/services/page-layout-widget.service';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';
import {
  widgetPositionSchema,
  widgetConfigurationSchemaWithoutDefaults,
  widgetTypeSchema,
} from 'src/engine/metadata-modules/page-layout/tools/schemas/widget.schema';
import {
  getObjectMetadataId,
  resolveConfigurationFieldNamesToIds,
} from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-field-names-to-metadata-ids.util';
import { CONDITIONAL_EVALUATION_DEVICES } from 'twenty-shared/conditional-evaluation';
import { FeatureFlagKey } from 'twenty-shared/types';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { PageLayoutWidgetToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-widget-tool.service';
import { computeFieldWidgetConfigurationUpdate } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-field-widget-configuration-update.util';
import { computePageLayoutWidgetVisibilityUpdateOrThrow } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-page-layout-widget-visibility-update-or-throw.util';

const updatePageLayoutWidgetSchema = z.object({
  widgetId: z.string().uuid().describe('The UUID of the widget to update'),
  title: z.string().optional().describe('New widget title'),
  type: widgetTypeSchema.optional().describe('New widget type'),
  position: widgetPositionSchema
    .optional()
    .describe(
      'New position matching the tab layoutMode: grid coordinates or vertical-list index',
    ),
  objectMetadataId: z
    .uuid()
    .optional()
    .describe('New object metadata ID. Provide this or objectName.'),
  objectName: z
    .string()
    .optional()
    .describe(
      'New object name, singular or plural. Resolved to a UUID — alternative to objectMetadataId.',
    ),
  configuration: widgetConfigurationSchemaWithoutDefaults.optional(),
  visibility: z
    .object({
      device: z.enum(CONDITIONAL_EVALUATION_DEVICES).optional(),
      roles: z
        .array(z.string().min(1))
        .optional()
        .describe('Role labels as shown in Settings > Roles'),
    })
    .nullable()
    .optional()
    .describe(
      'Edit Layout "Visibility": who sees the widget. null = everyone. device and roles combine with AND; several roles combine with OR. Replaces the current rule',
    ),
  fieldDisplayMode: z
    .enum([
      FieldDisplayMode.FIELD,
      FieldDisplayMode.CARD,
      FieldDisplayMode.EDITOR,
      FieldDisplayMode.TABLE,
    ])
    .optional()
    .describe(
      'Related Records / field widgets (type FIELD) only: Edit Layout "Layout" Field, Card or Editor. TABLE shows the widget\'s existing embedded view again',
    ),
  isUIEditable: z
    .boolean()
    .optional()
    .describe(
      '"Allow editing": inline editing of records in the widget. Takes effect on Table and Kanban layouts of Related Records widgets and on record table widgets',
    ),
});

@DefineTool({
  name: 'update_page_layout_widget',
  isDestructive: true,
  description: `Update a widget's properties, position, or configuration in a page layout (dashboard or record page).

Use get_dashboard or list_record_page_layouts first to find the widgetId and tab layoutMode. Record-page changes affect the shared layout for that object, not only the currently open record.

You can reference the object and fields by NAME instead of UUID: pass objectName and the *FieldName variants in configuration (aggregateFieldName, primaryAxisGroupByFieldName, secondaryAxisGroupByFieldName, groupByFieldName) and fieldName inside filter recordFilters. They are resolved server-side against the widget object, falling back to the widget's existing object when you don't change it. UUID variants still work and take precedence.

For Related Records widgets, use fieldDisplayMode to change how the field is shown and isUIEditable for Allow editing.`,
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class UpdatePageLayoutWidgetTool extends BaseTool<
  typeof updatePageLayoutWidgetSchema
> {
  readonly inputSchema = updatePageLayoutWidgetSchema;

  constructor(
    private readonly pageLayoutToolService: PageLayoutToolService,
    private readonly pageLayoutWidgetService: PageLayoutWidgetService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly pageLayoutWidgetToolService: PageLayoutWidgetToolService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context,
  }: ToolExecuteArgs<
    typeof updatePageLayoutWidgetSchema
  >): Promise<ToolOutput> {
    try {
      const {
        widgetId,
        objectName,
        configuration,
        fieldDisplayMode,
        isUIEditable,
        visibility,
        ...rest
      } = parameters;

      const hasFieldWidgetSettingsUpdate =
        isDefined(fieldDisplayMode) || isDefined(isUIEditable);

      if (
        hasFieldWidgetSettingsUpdate &&
        [configuration, rest.type, objectName, rest.objectMetadataId].some(
          isDefined,
        )
      ) {
        throw new PageLayoutWidgetException(
          'Send fieldDisplayMode and isUIEditable without configuration, type, objectName or objectMetadataId.',
          PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        );
      }

      const fieldWidgetConfiguration = hasFieldWidgetSettingsUpdate
        ? await this.computeFieldWidgetConfiguration({
            workspaceId: context.workspaceId,
            widgetId,
            fieldDisplayMode,
            isUIEditable,
          })
        : undefined;

      const hasConfigurationUpdate =
        isDefined(configuration) && !isEmptyObject(configuration);
      const shouldResolveIdentifiers =
        hasConfigurationUpdate || isNonEmptyString(objectName);

      let resolvedObjectMetadataId = rest.objectMetadataId;
      let resolvedConfiguration: AllPageLayoutWidgetConfiguration | undefined;

      if (
        configuration?.configurationType ===
          WidgetConfigurationType.FRONT_COMPONENT ||
        configuration?.configurationType === WidgetConfigurationType.TASKS
      ) {
        const existingWidget =
          await this.pageLayoutWidgetService.findByIdOrThrow({
            id: widgetId,
            workspaceId: context.workspaceId,
          });
        await this.pageLayoutToolService.assertWidgetAvailableOnPageLayoutOrThrow(
          {
            configuration,
            pageLayoutTabId: existingWidget.pageLayoutTabId,
            position: parameters.position,
            context: {
              workspaceId: context.workspaceId,
              callingApplication: context.application,
              workspaceCustomApplicationId:
                context.authContext?.workspace.workspaceCustomApplicationId ??
                undefined,
            },
          },
        );
      }

      if (shouldResolveIdentifiers) {
        const identifierMaps =
          await this.pageLayoutToolService.computePageLayoutIdentifierMaps({
            workspaceId: context.workspaceId,
          });

        resolvedObjectMetadataId = getObjectMetadataId({
          objectMetadataId: rest.objectMetadataId,
          objectName,
          maps: identifierMaps,
        });

        if (isDefined(configuration) && !isEmptyObject(configuration)) {
          const objectMetadataIdForFields =
            resolvedObjectMetadataId ??
            (
              await this.pageLayoutWidgetService.findByIdOrThrow({
                id: widgetId,
                workspaceId: context.workspaceId,
              })
            ).objectMetadataId;

          resolvedConfiguration = resolveConfigurationFieldNamesToIds(
            configuration,
            objectMetadataIdForFields,
            identifierMaps,
          );
        }
      }

      const updateData = Object.fromEntries(
        Object.entries({
          ...rest,
          objectMetadataId: resolvedObjectMetadataId,
          configuration: resolvedConfiguration ?? fieldWidgetConfiguration,
        }).filter(([key, value]) => {
          if (!isDefined(value)) {
            return false;
          }
          if (key === 'configuration' && isEmptyObject(value)) {
            return false;
          }

          return true;
        }),
      );

      const widget = await this.pageLayoutWidgetService.update({
        id: widgetId,
        workspaceId: context.workspaceId,
        updateData: {
          ...updateData,
          ...(!isUndefined(visibility) &&
            (await this.getVisibilityUpdate({
              visibility,
              workspaceId: context.workspaceId,
            }))),
        },
      });

      return {
        success: true,
        message: `Widget "${widget.title}" updated`,
        result: {
          widgetId: widget.id,
          title: widget.title,
          type: widget.type,
          position: widget.position,
          configuration: widget.configuration,
        },
      };
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to update widget: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }

  private async getVisibilityUpdate({
    visibility,
    workspaceId,
  }: {
    visibility: z.infer<typeof updatePageLayoutWidgetSchema>['visibility'];
    workspaceId: string;
  }) {
    const { flatRoleMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatRoleMaps'] },
      );

    const isWidgetConditionalAvailabilityEnabled =
      await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED,
        workspaceId,
      );

    return computePageLayoutWidgetVisibilityUpdateOrThrow({
      visibility,
      isWidgetConditionalAvailabilityEnabled,
      flatRoleMaps,
    });
  }

  private async computeFieldWidgetConfiguration({
    workspaceId,
    widgetId,
    fieldDisplayMode,
    isUIEditable,
  }: {
    workspaceId: string;
    widgetId: string;
    fieldDisplayMode: FieldDisplayMode | undefined;
    isUIEditable: boolean | undefined;
  }): Promise<AllPageLayoutWidgetConfiguration> {
    const widgetViewToolContext =
      await this.pageLayoutWidgetToolService.getWidgetDetails({
        includeStoredView: fieldDisplayMode === FieldDisplayMode.TABLE,
        workspaceId,
        widgetId,
      });

    return computeFieldWidgetConfigurationUpdate({
      fieldDisplayMode,
      isUIEditable,
      context: widgetViewToolContext,
    });
  }
}
