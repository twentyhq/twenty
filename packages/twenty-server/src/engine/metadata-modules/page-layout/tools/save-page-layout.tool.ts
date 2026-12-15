import { Logger } from '@nestjs/common';

import { isUndefined } from '@sniptt/guards';

import { ToolCategory } from 'twenty-shared/ai';
import {
  PageLayoutTabLayoutMode,
  PageLayoutType,
  type PageLayoutWidgetPosition,
  WidgetType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type PageLayoutWidgetDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/page-layout-widget.dto';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { PageLayoutWidgetService } from 'src/engine/metadata-modules/page-layout-widget/services/page-layout-widget.service';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';
import { type UpdatePageLayoutWithTabsInput } from 'src/engine/metadata-modules/page-layout/dtos/inputs/update-page-layout-with-tabs.input';
import { type PageLayoutDTO } from 'src/engine/metadata-modules/page-layout/dtos/page-layout.dto';
import {
  PageLayoutException,
  PageLayoutExceptionCode,
} from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { PageLayoutUpdateService } from 'src/engine/metadata-modules/page-layout/services/page-layout-update.service';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { SAVE_PAGE_LAYOUT_TOOL_DESCRIPTION } from 'src/engine/metadata-modules/page-layout/tools/constants/save-page-layout-tool-description.constant';
import {
  completeSaveWidgetConfigurationSchema,
  graphConfigurationSchema,
  isSaveWidgetConfigurationType,
  saveWidgetConfigurationSchema,
  widgetPositionSchema,
  widgetTypeSchema,
} from 'src/engine/metadata-modules/page-layout/tools/schemas/widget.schema';
import { DashboardPageLayoutAdapterService } from 'src/engine/metadata-modules/page-layout/tools/services/dashboard-page-layout-adapter.service';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { type PageLayoutIdentifierMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-identifier-maps.type';
import { type WidgetConfigurationInput } from 'src/engine/metadata-modules/page-layout/tools/types/widget-configuration-input.type';
import { mergeWidgetConfiguration } from 'src/engine/metadata-modules/page-layout/tools/utils/merge-widget-configuration.util';
import {
  getObjectMetadataId,
  resolveConfigurationFieldNamesToIds,
} from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-field-names-to-metadata-ids.util';
import { buildPageLayoutToolOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-tool-output.util';

const widgetSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe('Id of a widget to keep or move; omit to create one.'),
  title: z.string().optional(),
  type: z
    .enum([...widgetTypeSchema.options, WidgetType.FIELD, WidgetType.FIELDS])
    .optional(),
  position: widgetPositionSchema
    .optional()
    .describe("Matches the tab's layoutMode. Required for a new widget."),
  objectName: z
    .string()
    .optional()
    .describe('Object the widget shows, singular or plural name.'),
  configuration: saveWidgetConfigurationSchema.optional(),
});

const tabSchema = z.strictObject({
  id: z.uuid().optional().describe('Id of a tab to keep; omit to create one.'),
  title: z.string().optional().describe('Required for a new tab.'),
  icon: z.string().nullable().optional(),
  layoutMode: z
    .enum(PageLayoutTabLayoutMode)
    .optional()
    .describe('GRID (default) for dashboards, VERTICAL_LIST for record pages.'),
  widgets: z
    .array(widgetSchema)
    .optional()
    .describe(
      'The full list of the tab’s widgets, in any order. Omit to keep them as they are.',
    ),
});

const savePageLayoutSchema = z.strictObject({
  id: z
    .uuid()
    .optional()
    .describe(
      'Page layout id or dashboard id to update. Omit to create a dashboard.',
    ),
  type: z
    .enum([PageLayoutType.DASHBOARD])
    .optional()
    .describe('What to create when id is omitted.'),
  name: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe('Required to create. For a dashboard, its title.'),
  tabs: z
    .array(tabSchema)
    .min(1)
    .optional()
    .describe(
      'The full list of tabs, in display order: tabs left out are removed. Omit to keep them as they are.',
    ),
  dryRun: z
    .boolean()
    .optional()
    .default(false)
    .describe('Validate and return the planned changes without saving.'),
});

type SaveTabInput = z.infer<typeof tabSchema>;
type SaveWidgetInput = z.infer<typeof widgetSchema>;
type StoredTab = NonNullable<PageLayoutDTO['tabs']>[number];

type SaveContext = {
  pageLayout: Pick<PageLayoutDTO, 'type' | 'objectMetadataId'>;
  storedWidgetsById: Map<string, PageLayoutWidgetDTO>;
  identifierMaps: PageLayoutIdentifierMaps;
  toolContext: ToolContext;
};

type MergedWidget =
  UpdatePageLayoutWithTabsInput['tabs'][number]['widgets'][number];

// A widget placed at a taken index goes before the one there; the rest shift down only as needed
const spreadVerticalListIndexes = ({
  widgets,
  placedWidgetIds,
}: {
  widgets: MergedWidget[];
  placedWidgetIds: Set<string>;
}): MergedWidget[] => {
  const indexOf = (widget: MergedWidget) =>
    widget.position?.layoutMode === PageLayoutTabLayoutMode.VERTICAL_LIST
      ? widget.position.index
      : 0;

  return [...widgets]
    .sort(
      (widgetA, widgetB) =>
        indexOf(widgetA) - indexOf(widgetB) ||
        Number(placedWidgetIds.has(widgetB.id)) -
          Number(placedWidgetIds.has(widgetA.id)),
    )
    .reduce<{ spreadWidgets: MergedWidget[]; previousIndex: number }>(
      ({ spreadWidgets, previousIndex }, widget) => {
        const index = Math.max(indexOf(widget), previousIndex + 1);

        return {
          spreadWidgets: [
            ...spreadWidgets,
            index === indexOf(widget)
              ? widget
              : {
                  ...widget,
                  position: {
                    ...widget.position,
                    layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
                    index,
                  },
                },
          ],
          previousIndex: index,
        };
      },
      { spreadWidgets: [], previousIndex: -1 },
    ).spreadWidgets;
};

type MergedTree = {
  tabs: UpdatePageLayoutWithTabsInput['tabs'];
  widgetIdsNeedingRelatedRecordsView: string[];
};

const buildInvalidInputError = (message: string) =>
  new PageLayoutException(
    message,
    PageLayoutExceptionCode.INVALID_PAGE_LAYOUT_DATA,
  );

@DefineTool({
  name: 'save_page_layout',
  description: SAVE_PAGE_LAYOUT_TOOL_DESCRIPTION,
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class SavePageLayoutTool extends BaseTool<typeof savePageLayoutSchema> {
  private readonly logger = new Logger(SavePageLayoutTool.name);

  readonly inputSchema = savePageLayoutSchema;

  constructor(
    private readonly pageLayoutToolService: PageLayoutToolService,
    private readonly dashboardPageLayoutAdapterService: DashboardPageLayoutAdapterService,
    private readonly pageLayoutService: PageLayoutService,
    private readonly pageLayoutUpdateService: PageLayoutUpdateService,
    private readonly pageLayoutWidgetService: PageLayoutWidgetService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof savePageLayoutSchema>): Promise<ToolOutput> {
    try {
      return isDefined(input.id)
        ? await this.update({ ...input, id: input.id }, context)
        : await this.create(input, context);
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to save page layout: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }

  private async create(
    input: z.infer<typeof savePageLayoutSchema>,
    context: ToolContext,
  ): Promise<ToolOutput> {
    if (!isDefined(input.name)) {
      throw buildInvalidInputError('name is required to create a page layout');
    }

    const type = input.type ?? PageLayoutType.DASHBOARD;
    const tree = await this.mergeTree({
      tabs: input.tabs ?? [{ title: 'Main', widgets: [] }],
      storedTabs: [],
      saveContext: await this.buildSaveContext({
        pageLayout: { type, objectMetadataId: null },
        storedTabs: [],
        context,
      }),
    });

    if (input.dryRun) {
      return {
        success: true,
        message: `"${input.name}" is valid and was not created (dry run)`,
        result: {
          dryRun: true,
          changes: {
            tabs: { created: tree.tabs.map((tab) => tab.title) },
            widgets: {
              created: tree.tabs.flatMap((tab) =>
                tab.widgets.map((widget) => widget.title),
              ),
            },
          },
        },
      };
    }

    const pageLayout = await this.pageLayoutService.create({
      createPageLayoutInput: { name: input.name, type },
      workspaceId: context.workspaceId,
    });

    try {
      await this.pageLayoutUpdateService.updatePageLayoutWithTabs({
        id: pageLayout.id,
        workspaceId: context.workspaceId,
        input: {
          name: input.name,
          type,
          objectMetadataId: null,
          tabs: tree.tabs,
        },
      });
      await this.dashboardPageLayoutAdapterService.createDashboard({
        title: input.name,
        pageLayoutId: pageLayout.id,
        workspaceId: context.workspaceId,
        authContext: context.authContext,
      });
    } catch (error) {
      await this.pageLayoutService
        .destroy({
          id: pageLayout.id,
          workspaceId: context.workspaceId,
          isLinkedDashboardAlreadyDestroyed: true,
        })
        .catch((cleanupError) =>
          this.logger.error(
            `Could not remove page layout ${pageLayout.id} after a failed save`,
            cleanupError,
          ),
        );

      throw error;
    }

    return this.buildSavedOutput({
      id: pageLayout.id,
      context,
      message: `Created "${input.name}"`,
    });
  }

  private async update(
    input: z.infer<typeof savePageLayoutSchema> & { id: string },
    context: ToolContext,
  ): Promise<ToolOutput> {
    if (isDefined(input.type)) {
      throw buildInvalidInputError(
        'type only applies when creating: omit it, or omit id to create',
      );
    }

    const { pageLayout, dashboard } =
      await this.dashboardPageLayoutAdapterService.findPageLayoutWithDashboardOrThrow(
        {
          id: input.id,
          workspaceId: context.workspaceId,
          authContext: context.authContext,
        },
      );
    const storedTabs = (pageLayout.tabs ?? [])
      .filter((tab) => tab.isActive)
      .sort((tabA, tabB) => tabA.position - tabB.position);
    const tree = await this.mergeTree({
      tabs:
        input.tabs ?? storedTabs.map((tab): SaveTabInput => ({ id: tab.id })),
      storedTabs,
      saveContext: await this.buildSaveContext({
        pageLayout,
        storedTabs,
        context,
      }),
    });
    const name = input.name ?? dashboard?.title ?? pageLayout.name;
    const updateInput: UpdatePageLayoutWithTabsInput = {
      name: isDefined(dashboard) ? name : (input.name ?? pageLayout.name),
      type: pageLayout.type,
      objectMetadataId: pageLayout.objectMetadataId ?? null,
      tabs: tree.tabs,
    };

    if (input.dryRun) {
      const changes =
        await this.pageLayoutUpdateService.planPageLayoutWithTabsUpdate({
          id: pageLayout.id,
          workspaceId: context.workspaceId,
          input: updateInput,
        });

      return {
        success: true,
        message: `The changes to "${name}" are valid and were not saved (dry run)`,
        result: {
          dryRun: true,
          changes: {
            ...changes,
            ...(isDefined(input.name) && { renamedTo: name }),
          },
        },
      };
    }

    await this.pageLayoutUpdateService.updatePageLayoutWithTabs({
      id: pageLayout.id,
      workspaceId: context.workspaceId,
      input: updateInput,
    });

    if (isDefined(dashboard) && isDefined(input.name)) {
      await this.dashboardPageLayoutAdapterService.renameDashboard({
        id: dashboard.id,
        title: input.name,
        authContext: context.authContext,
      });
    }

    await this.createRelatedRecordsViews({
      widgetIds: tree.widgetIdsNeedingRelatedRecordsView,
      context,
    });

    return this.buildSavedOutput({
      id: pageLayout.id,
      context,
      message: `Saved "${name}"`,
    });
  }

  private async buildSaveContext({
    pageLayout,
    storedTabs,
    context,
  }: {
    pageLayout: SaveContext['pageLayout'];
    storedTabs: StoredTab[];
    context: ToolContext;
  }): Promise<SaveContext> {
    return {
      pageLayout,
      storedWidgetsById: new Map(
        storedTabs
          .flatMap((tab) => tab.widgets ?? [])
          .filter((widget) => widget.isActive)
          .map((widget) => [widget.id, widget]),
      ),
      identifierMaps:
        await this.pageLayoutToolService.computePageLayoutIdentifierMaps({
          workspaceId: context.workspaceId,
        }),
      toolContext: context,
    };
  }

  private async mergeTree({
    tabs,
    storedTabs,
    saveContext,
  }: {
    tabs: SaveTabInput[];
    storedTabs: StoredTab[];
    saveContext: SaveContext;
  }): Promise<MergedTree> {
    const storedTabsById = new Map(storedTabs.map((tab) => [tab.id, tab]));
    const widgetIdsNeedingRelatedRecordsView: string[] = [];
    const mergedTabs: UpdatePageLayoutWithTabsInput['tabs'] = [];
    const defaultLayoutMode =
      saveContext.pageLayout.type === PageLayoutType.RECORD_PAGE
        ? PageLayoutTabLayoutMode.VERTICAL_LIST
        : PageLayoutTabLayoutMode.GRID;
    let previousPosition = -1;

    for (const tab of tabs) {
      const storedTab = isDefined(tab.id)
        ? storedTabsById.get(tab.id)
        : undefined;

      if (isDefined(tab.id) && !isDefined(storedTab)) {
        throw buildInvalidInputError(
          `Tab "${tab.id}" is not an active tab of this page layout`,
        );
      }

      const title = tab.title ?? storedTab?.title;

      if (!isDefined(title)) {
        throw buildInvalidInputError('A new tab needs a title');
      }

      const tabId = tab.id ?? uuidv4();
      const layoutMode =
        tab.layoutMode ?? storedTab?.layoutMode ?? defaultLayoutMode;
      const widgets =
        tab.widgets ??
        (storedTab?.widgets ?? [])
          .filter((widget) => widget.isActive)
          .map((widget): SaveWidgetInput => ({ id: widget.id }));
      const mergedWidgets: MergedWidget[] = [];
      const placedWidgetIds = new Set<string>();

      for (const widget of widgets) {
        const { mergedWidget, needsRelatedRecordsView } =
          await this.mergeWidget({
            widget,
            tabId,
            layoutMode,
            saveContext,
          });

        mergedWidgets.push(mergedWidget);

        if (isDefined(widget.position)) {
          placedWidgetIds.add(mergedWidget.id);
        }

        if (needsRelatedRecordsView) {
          widgetIdsNeedingRelatedRecordsView.push(mergedWidget.id);
        }
      }

      // Tabs already in order keep their position, so reordering one does not rewrite the others
      const position =
        isDefined(storedTab) && storedTab.position > previousPosition
          ? storedTab.position
          : previousPosition + 1;

      previousPosition = position;
      mergedTabs.push({
        id: tabId,
        title,
        position,
        icon: isUndefined(tab.icon) ? (storedTab?.icon ?? null) : tab.icon,
        layoutMode,
        widgets:
          layoutMode === PageLayoutTabLayoutMode.VERTICAL_LIST
            ? spreadVerticalListIndexes({
                widgets: mergedWidgets,
                placedWidgetIds,
              })
            : mergedWidgets,
      });
    }

    if (widgetIdsNeedingRelatedRecordsView.length > 0) {
      await this.pageLayoutToolService.assertCanCreateRelatedRecordsViewOrThrow(
        saveContext.toolContext.authContext,
      );
    }

    return { tabs: mergedTabs, widgetIdsNeedingRelatedRecordsView };
  }

  private async mergeWidget({
    widget,
    tabId,
    layoutMode,
    saveContext: { pageLayout, storedWidgetsById, identifierMaps, toolContext },
  }: {
    widget: SaveWidgetInput;
    tabId: string;
    layoutMode: PageLayoutTabLayoutMode;
    saveContext: SaveContext;
  }) {
    const storedWidget = isDefined(widget.id)
      ? storedWidgetsById.get(widget.id)
      : undefined;

    if (isDefined(widget.id) && !isDefined(storedWidget)) {
      throw buildInvalidInputError(
        `Widget "${widget.id}" is not an active widget of this page layout`,
      );
    }

    const title = widget.title ?? storedWidget?.title;
    const type = widget.type ?? storedWidget?.type;
    const position: PageLayoutWidgetPosition | undefined =
      widget.position ?? storedWidget?.position ?? undefined;
    const label = `Widget "${title ?? widget.id ?? 'new'}"`;

    if (!isDefined(title) || !isDefined(type)) {
      throw buildInvalidInputError(`${label} needs a title and a type`);
    }

    if (!isDefined(position) || position.layoutMode !== layoutMode) {
      throw buildInvalidInputError(
        `${label} needs a position whose layoutMode matches its tab (${layoutMode})`,
      );
    }

    let objectMetadataId =
      getObjectMetadataId({
        objectMetadataId: undefined,
        objectName: widget.objectName,
        maps: identifierMaps,
      }) ??
      storedWidget?.objectMetadataId ??
      null;

    if (!isDefined(widget.configuration)) {
      if (!isDefined(storedWidget)) {
        throw buildInvalidInputError(`${label} needs a configuration`);
      }

      return {
        mergedWidget: {
          id: storedWidget.id,
          pageLayoutTabId: tabId,
          title,
          type,
          objectMetadataId,
          position,
          configuration: storedWidget.configuration,
        },
        needsRelatedRecordsView: false,
      };
    }

    const { configurationType } = widget.configuration;
    const isFieldWidget =
      configurationType === WidgetConfigurationType.FIELD ||
      configurationType === WidgetConfigurationType.FIELDS;

    if (isFieldWidget) {
      if (
        isDefined(objectMetadataId) &&
        objectMetadataId !== pageLayout.objectMetadataId
      ) {
        throw buildInvalidInputError(
          `${label}: field widgets show the record page's own object`,
        );
      }
      objectMetadataId = pageLayout.objectMetadataId ?? null;
    }

    const isStoredConfigurationType =
      storedWidget?.configuration.configurationType === configurationType;

    if (
      !isStoredConfigurationType &&
      !isSaveWidgetConfigurationType(configurationType)
    ) {
      throw buildInvalidInputError(
        `${label}: ${configurationType} widgets cannot be created or converted with tools`,
      );
    }

    const mergedConfiguration = isStoredConfigurationType
      ? mergeWidgetConfiguration({
          storedConfiguration: storedWidget.configuration,
          configuration: widget.configuration,
        })
      : widget.configuration;
    const validation = isSaveWidgetConfigurationType(configurationType)
      ? completeSaveWidgetConfigurationSchema.safeParse(mergedConfiguration)
      : undefined;

    if (isDefined(validation) && !validation.success) {
      throw buildInvalidInputError(
        `${label} configuration: ${z.prettifyError(validation.error)}`,
      );
    }

    // Only a new chart takes the schema's defaults; parsing a stored one would drop keys tools do not expose
    const graphConfigurationWithDefaults = isStoredConfigurationType
      ? undefined
      : graphConfigurationSchema.safeParse(mergedConfiguration).data;
    const shouldResolveFieldNames =
      isSaveWidgetConfigurationType(configurationType) &&
      !(
        isStoredConfigurationType &&
        configurationType === WidgetConfigurationType.FIELDS
      );
    let configuration = (
      shouldResolveFieldNames
        ? resolveConfigurationFieldNamesToIds(
            (graphConfigurationWithDefaults ??
              mergedConfiguration) as WidgetConfigurationInput,
            objectMetadataId ?? undefined,
            identifierMaps,
          )
        : mergedConfiguration
    ) as AllPageLayoutWidgetConfiguration;

    if (
      configuration.configurationType ===
        WidgetConfigurationType.STANDALONE_RICH_TEXT &&
      (storedWidget?.configuration.configurationType !==
        WidgetConfigurationType.STANDALONE_RICH_TEXT ||
        configuration.body !== storedWidget.configuration.body)
    ) {
      configuration =
        this.pageLayoutWidgetService.enrichRichTextConfigurationBody(
          configuration,
        );
    }

    await this.pageLayoutToolService.assertWidgetAvailableOnPageLayoutOrThrow({
      configuration,
      pageLayout,
      context: {
        workspaceId: toolContext.workspaceId,
        callingApplication: toolContext.application,
        workspaceCustomApplicationId:
          toolContext.authContext?.workspace.workspaceCustomApplicationId ??
          undefined,
      },
    });

    const displaySettings = await this.resolveDisplaySettings({
      configuration,
      storedWidget,
      pageLayoutType: pageLayout.type,
      toolContext,
    });

    return {
      mergedWidget: {
        id: storedWidget?.id ?? uuidv4(),
        pageLayoutTabId: tabId,
        title,
        type,
        objectMetadataId,
        position,
        configuration: displaySettings.configuration,
      },
      needsRelatedRecordsView: displaySettings.needsRelatedRecordsView,
    };
  }

  // A related-records table needs a view scoped to the current record: it is created once the widget is saved
  private async resolveDisplaySettings({
    configuration,
    storedWidget,
    pageLayoutType,
    toolContext,
  }: {
    configuration: AllPageLayoutWidgetConfiguration;
    storedWidget: PageLayoutWidgetDTO | undefined;
    pageLayoutType: PageLayoutType;
    toolContext: ToolContext;
  }): Promise<{
    configuration: AllPageLayoutWidgetConfiguration;
    needsRelatedRecordsView: boolean;
  }> {
    const storedConfiguration = storedWidget?.configuration;

    if (
      configuration.configurationType === WidgetConfigurationType.FIELD &&
      configuration.fieldDisplayMode === FieldDisplayMode.TABLE &&
      !isDefined(configuration.viewId) &&
      pageLayoutType === PageLayoutType.RECORD_PAGE
    ) {
      return {
        configuration: {
          ...configuration,
          fieldDisplayMode:
            storedConfiguration?.configurationType ===
            WidgetConfigurationType.FIELD
              ? storedConfiguration.fieldDisplayMode
              : FieldDisplayMode.CARD,
        },
        needsRelatedRecordsView: true,
      };
    }

    if (
      !isDefined(storedWidget) ||
      !isDefined(storedConfiguration) ||
      (configuration.configurationType !== WidgetConfigurationType.FIELD &&
        configuration.configurationType !==
          WidgetConfigurationType.RECORD_TABLE)
    ) {
      return { configuration, needsRelatedRecordsView: false };
    }

    const storedSettings = storedConfiguration as Partial<
      Record<'fieldDisplayMode' | 'isUIEditable', unknown>
    >;
    const fieldDisplayMode =
      configuration.configurationType === WidgetConfigurationType.FIELD &&
      configuration.fieldDisplayMode !== storedSettings.fieldDisplayMode
        ? configuration.fieldDisplayMode
        : undefined;
    const isUIEditable =
      configuration.isUIEditable !== storedSettings.isUIEditable
        ? configuration.isUIEditable
        : undefined;

    if (!isDefined(fieldDisplayMode) && !isDefined(isUIEditable)) {
      return { configuration, needsRelatedRecordsView: false };
    }

    const displayConfiguration =
      await this.pageLayoutToolService.getWidgetDisplayConfigurationOrThrow({
        widgetId: storedWidget.id,
        workspaceId: toolContext.workspaceId,
        authContext: toolContext.authContext,
        // The checks compare the stored display settings with the requested ones
        configuration: {
          ...configuration,
          ...('fieldDisplayMode' in storedSettings && {
            fieldDisplayMode: storedSettings.fieldDisplayMode,
          }),
          ...('isUIEditable' in storedSettings && {
            isUIEditable: storedSettings.isUIEditable,
          }),
        } as AllPageLayoutWidgetConfiguration,
        fieldDisplayMode,
        isUIEditable,
      });

    return {
      configuration: displayConfiguration.configuration,
      needsRelatedRecordsView:
        displayConfiguration.shouldCreateRelatedRecordsView,
    };
  }

  private async createRelatedRecordsViews({
    widgetIds,
    context,
  }: {
    widgetIds: string[];
    context: ToolContext;
  }): Promise<void> {
    for (const widgetId of widgetIds) {
      const { configuration, shouldCreateRelatedRecordsView } =
        await this.pageLayoutToolService.getWidgetDisplayConfigurationOrThrow({
          widgetId,
          workspaceId: context.workspaceId,
          authContext: context.authContext,
          fieldDisplayMode: FieldDisplayMode.TABLE,
        });

      await this.pageLayoutWidgetService.update({
        id: widgetId,
        workspaceId: context.workspaceId,
        updateData: { configuration },
        shouldCreateRelatedRecordsView,
        authContext: context.authContext,
      });
    }
  }

  private async buildSavedOutput({
    id,
    context,
    message,
  }: {
    id: string;
    context: ToolContext;
    message: string;
  }): Promise<ToolOutput> {
    const { pageLayout, dashboard } =
      await this.dashboardPageLayoutAdapterService.findPageLayoutWithDashboardOrThrow(
        {
          id,
          workspaceId: context.workspaceId,
          authContext: context.authContext,
        },
      );
    const output = buildPageLayoutToolOutput({
      pageLayout,
      dashboardId: dashboard?.id,
      maps: await this.pageLayoutToolService.getWidgetToolOutputMaps(
        context.workspaceId,
      ),
    });

    return {
      success: true,
      message,
      result: { ...output, name: dashboard?.title ?? output.name },
    };
  }
}
