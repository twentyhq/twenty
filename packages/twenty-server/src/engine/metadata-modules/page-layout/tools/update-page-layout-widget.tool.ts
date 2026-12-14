import { t } from '@lingui/core/macro';
import { ToolCategory } from 'twenty-shared/ai';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isEmptyObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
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

const updatePageLayoutWidgetSchema = z
  .object({
    id: z.string().uuid().describe('The UUID of the widget to update'),
    title: z.string().optional().describe('New widget title'),
    type: widgetTypeSchema.optional().describe('New widget type'),
    pageLayoutTabId: z
      .uuid()
      .optional()
      .describe(
        'Move the widget to another tab of the same page layout. Requires a position matching that tab layoutMode.',
      ),
    position: widgetPositionSchema
      .optional()
      .describe(
        'New position matching the tab layoutMode: grid coordinates, or a vertical-list index where the other widgets shift to make room',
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
    fieldDisplayMode: z
      .enum(FieldDisplayMode)
      .exclude(['VIEW'])
      .optional()
      .describe(
        'Display a field as Field, Card, or Editor, or use TABLE to show its related records scoped to the open record. TABLE creates the view if the widget has none.',
      ),
    isUIEditable: z
      .boolean()
      .optional()
      .describe('Allow inline editing on a Table or Kanban widget.'),
  })
  .refine(
    ({ pageLayoutTabId, position }) =>
      !isDefined(pageLayoutTabId) || isDefined(position),
    'Provide a position for the destination tab.',
  );

@DefineTool({
  name: 'update_page_layout_widget',
  isDestructive: true,
  description: `Update a widget's properties or configuration, or move it within its tab or to another tab of the same page layout (dashboard or record page).

Use get_dashboard or list_record_page_layouts first to find the widget id, the tabs and their layoutMode, and the current widget positions. Record-page changes affect the shared layout for that object, not only the currently open record.

You can reference the object and fields by NAME instead of UUID: pass objectName and the *FieldName variants in configuration (aggregateFieldName, primaryAxisGroupByFieldName, secondaryAxisGroupByFieldName, groupByFieldName) and fieldName inside filter recordFilters. They are resolved server-side against the widget object, falling back to the widget's existing object when you don't change it. UUID variants still work and take precedence.

Only provide fields you want to change - others remain unchanged.`,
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
        id: widgetId,
        objectName,
        configuration,
        fieldDisplayMode,
        isUIEditable,
        ...rest
      } = parameters;
      const hasDisplaySettings =
        isDefined(fieldDisplayMode) || isDefined(isUIEditable);

      const hasConfigurationUpdate =
        isDefined(configuration) && !isEmptyObject(configuration);
      const shouldResolveIdentifiers =
        hasConfigurationUpdate || isNonEmptyString(objectName);

      let resolvedObjectMetadataId = rest.objectMetadataId;
      let resolvedConfiguration: AllPageLayoutWidgetConfiguration | undefined;

      if (isDefined(rest.pageLayoutTabId)) {
        const [existingWidget, destinationPageLayout] = await Promise.all([
          this.pageLayoutWidgetService.findByIdOrThrow({
            id: widgetId,
            workspaceId: context.workspaceId,
          }),
          this.pageLayoutToolService.findActivePageLayoutForTabOrThrow({
            pageLayoutTabId: rest.pageLayoutTabId,
            position: rest.position,
            workspaceId: context.workspaceId,
          }),
        ]);

        if (
          !destinationPageLayout.tabs?.some(
            (tab) => tab.id === existingWidget.pageLayoutTabId,
          )
        ) {
          throw new PageLayoutWidgetException(
            t`Widgets can only move to a tab of the same page layout.`,
            PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
          );
        }
      }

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
            pageLayoutTabId:
              rest.pageLayoutTabId ?? existingWidget.pageLayoutTabId,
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

      let shouldCreateRelatedRecordsView = false;

      if (hasDisplaySettings) {
        const displayConfiguration =
          await this.pageLayoutToolService.getWidgetDisplayConfigurationOrThrow(
            {
              widgetId,
              workspaceId: context.workspaceId,
              authContext: context.authContext,
              configuration: resolvedConfiguration,
              fieldDisplayMode,
              isUIEditable,
            },
          );

        resolvedConfiguration = displayConfiguration.configuration;
        shouldCreateRelatedRecordsView =
          displayConfiguration.shouldCreateRelatedRecordsView;
      }

      const updateData = Object.fromEntries(
        Object.entries({
          ...rest,
          objectMetadataId: resolvedObjectMetadataId,
          configuration: resolvedConfiguration,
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
        updateData,
        shouldCreateRelatedRecordsView,
        shouldShiftVerticalListSiblings: true,
        authContext: context.authContext,
      });

      return {
        success: true,
        message: `Widget "${widget.title}" updated`,
        result: {
          widgetId: widget.id,
          title: widget.title,
          type: widget.type,
          pageLayoutTabId: widget.pageLayoutTabId,
          position: widget.position,
          configuration:
            await this.pageLayoutToolService.getWidgetConfigurationForToolOutput(
              {
                configuration: widget.configuration,
                workspaceId: context.workspaceId,
              },
            ),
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
}
