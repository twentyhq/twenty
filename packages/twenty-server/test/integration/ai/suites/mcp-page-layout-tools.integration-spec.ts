import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { destroyOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/destroy-one-page-layout-tab.util';
import { createOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/create-one-page-layout-widget.util';
import { destroyOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/destroy-one-page-layout-widget.util';
import { updateOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/update-one-page-layout-widget.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { createOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/create-one-view-filter.util';
import { findViewFilters } from 'test/integration/metadata/suites/view-filter/utils/find-view-filters.util';
import { findViews } from 'test/integration/metadata/suites/view/utils/find-views.util';
import { createOneView } from 'test/integration/metadata/suites/view/utils/create-one-view.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import {
  PageLayoutTabLayoutMode,
  PageLayoutType,
  ViewFilterOperand,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';
import { isCurrentRecordViewFilter, isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { type FieldMetadataEntity } from 'src/engine/metadata-modules/field-metadata/field-metadata.entity';
import { type PageLayoutTabEntity } from 'src/engine/metadata-modules/page-layout-tab/entities/page-layout-tab.entity';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type CreatePageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/create-page-layout-widget.tool';
import { type GetPageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/get-page-layout-widget.tool';
import { type ListRecordPageLayoutsTool } from 'src/engine/metadata-modules/page-layout/tools/list-record-page-layouts.tool';
import { type UpdatePageLayoutWidgetViewTool } from 'src/engine/metadata-modules/page-layout/tools/update-page-layout-widget-view.tool';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const NAME_PREFIX = 'MCP page layout tools';

type GetPageLayoutWidgetResult = NonNullable<
  Awaited<ReturnType<GetPageLayoutWidgetTool['execute']>>['result']
>;

type UpdateWidgetViewSettings = Omit<
  Parameters<UpdatePageLayoutWidgetViewTool['execute']>[0]['input'],
  'id'
>;

type ListRecordPageLayoutsResult = NonNullable<
  Awaited<ReturnType<ListRecordPageLayoutsTool['execute']>>['result']
>;

const runPageLayoutTool = async <TResult>({
  toolName,
  toolArguments,
}: {
  toolName: string;
  toolArguments: Record<string, unknown>;
}): Promise<TResult> => {
  const output = await executeToolThroughMcp<TResult>({
    toolName,
    toolArguments,
  });

  expect(output.error).toBeUndefined();
  expect(output.success).toBe(true);
  jestExpectToBeDefined(output.result);

  return output.result;
};

describe('MCP page layout tools (integration)', () => {
  let companyObjectMetadataId: string;
  let pageLayoutId: string;
  let pageLayoutTabId: string;
  let viewId: string;
  let stageFieldMetadataId: string;
  let relatedRecordsWidgetId: string;
  let cardWidgetId: string;
  let inactiveWidgetId: string;

  const widgetArguments = (
    settings: Pick<
      Parameters<CreatePageLayoutWidgetTool['execute']>[0]['input'],
      'type' | 'configuration' | 'objectName'
    >,
    row = 3,
  ) => ({
    ...settings,
    title: `${NAME_PREFIX} ${settings.type}`,
    pageLayoutTabId,
    position: {
      layoutMode: PageLayoutTabLayoutMode.GRID,
      row,
      column: 0,
      rowSpan: 1,
      columnSpan: 1,
    },
  });

  const createFieldWidget = async ({
    title,
    row,
    fieldMetadataId,
    fieldDisplayMode,
    widgetViewId,
    nestedRelationFieldMetadataId,
  }: {
    title: string;
    row: number;
    fieldMetadataId: string;
    fieldDisplayMode: FieldDisplayMode;
    widgetViewId?: string;
    nestedRelationFieldMetadataId?: string;
  }) => {
    const { data } = await createOnePageLayoutWidget({
      expectToFail: false,
      input: {
        title,
        type: WidgetType.FIELD,
        pageLayoutTabId,
        objectMetadataId: companyObjectMetadataId,
        position: {
          layoutMode: PageLayoutTabLayoutMode.GRID,
          row,
          column: 0,
          rowSpan: 1,
          columnSpan: 1,
        },
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldMetadataId,
          fieldDisplayMode,
          nestedRelationFieldMetadataId,
          viewId: widgetViewId,
        },
      },
    });

    return data.createPageLayoutWidget.id;
  };

  beforeAll(async () => {
    companyObjectMetadataId = await findObjectMetadataIdByName('company');
    const opportunityObjectMetadataId =
      await findObjectMetadataIdByName('opportunity');
    const opportunitiesFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: companyObjectMetadataId,
      fieldName: 'opportunities',
    });
    stageFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: opportunityObjectMetadataId,
      fieldName: 'stage',
    });

    const { data: layoutData } = await createOnePageLayout({
      expectToFail: false,
      input: {
        name: `${NAME_PREFIX} company page`,
        type: PageLayoutType.RECORD_PAGE,
        objectMetadataId: companyObjectMetadataId,
      },
    });

    pageLayoutId = layoutData.createPageLayout.id;

    const gridTab = await runPageLayoutTool<{ pageLayoutTabId: string }>({
      toolName: 'create_page_layout_tab',
      toolArguments: {
        title: `${NAME_PREFIX} tab`,
        pageLayoutId,
        layoutMode: PageLayoutTabLayoutMode.GRID,
      },
    });
    pageLayoutTabId = gridTab.pageLayoutTabId;

    const { data: viewData } = await createOneView({
      expectToFail: false,
      input: {
        name: `${NAME_PREFIX} opportunities`,
        objectMetadataId: opportunityObjectMetadataId,
        icon: 'IconLayoutKanban',
        type: ViewType.KANBAN_WIDGET,
        mainGroupByFieldMetadataId: stageFieldMetadataId,
      },
    });

    viewId = viewData.createView.id;

    relatedRecordsWidgetId = await createFieldWidget({
      title: `${NAME_PREFIX} opportunities board`,
      row: 0,
      fieldMetadataId: opportunitiesFieldMetadataId,
      fieldDisplayMode: FieldDisplayMode.TABLE,
      widgetViewId: viewId,
    });
    const card = await runPageLayoutTool<{ widgetId: string }>({
      toolName: 'create_page_layout_widget',
      toolArguments: widgetArguments(
        {
          type: WidgetType.FIELD,
          configuration: {
            configurationType: WidgetConfigurationType.FIELD,
            fieldName: 'opportunities',
            fieldDisplayMode: FieldDisplayMode.CARD,
          },
        },
        1,
      ),
    });
    cardWidgetId = card.widgetId;
    inactiveWidgetId = await createFieldWidget({
      title: `${NAME_PREFIX} inactive cards`,
      row: 2,
      fieldMetadataId: opportunitiesFieldMetadataId,
      fieldDisplayMode: FieldDisplayMode.CARD,
    });

    await updateOnePageLayoutWidget({
      expectToFail: false,
      input: { id: inactiveWidgetId, isActive: false },
    });
  });

  afterAll(async () => {
    for (const widgetId of [
      relatedRecordsWidgetId,
      cardWidgetId,
      inactiveWidgetId,
    ]) {
      await destroyOnePageLayoutWidget({
        expectToFail: false,
        input: { id: widgetId },
      });
    }
    await destroyOneView({ expectToFail: false, viewId });
    await destroyOnePageLayoutTab({
      expectToFail: false,
      input: { id: pageLayoutTabId },
    });
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: pageLayoutId },
    });
  });

  it('places a widget by list index and moves another into the tab', async () => {
    const tab = await runPageLayoutTool<{
      pageLayoutTabId: string;
      layoutMode: PageLayoutTabLayoutMode;
    }>({
      toolName: 'create_page_layout_tab',
      toolArguments: { pageLayoutId, title: `${NAME_PREFIX} details` },
    });
    let widgetId: string | undefined;
    let movedWidgetId: string | undefined;
    try {
      expect(tab.layoutMode).toBe(PageLayoutTabLayoutMode.VERTICAL_LIST);
      const position = { layoutMode: tab.layoutMode, index: 0 };
      const widget = await runPageLayoutTool<{ widgetId: string }>({
        toolName: 'create_page_layout_widget',
        toolArguments: {
          pageLayoutTabId: tab.pageLayoutTabId,
          title: 'Company name',
          type: WidgetType.FIELD,
          configuration: {
            configurationType: WidgetConfigurationType.FIELD,
            fieldName: 'name',
            fieldDisplayMode: FieldDisplayMode.FIELD,
          },
          position,
        },
      });
      widgetId = widget.widgetId;
      expect(
        await runPageLayoutTool<GetPageLayoutWidgetResult>({
          toolName: 'get_page_layout_widget',
          toolArguments: { id: widgetId },
        }),
      ).toMatchObject({
        widget: { pageLayoutTabId: tab.pageLayoutTabId, position },
      });

      movedWidgetId = await createFieldWidget({
        title: 'Moved',
        row: 20,
        fieldMetadataId: await findFieldMetadataIdByName({
          objectMetadataId: companyObjectMetadataId,
          fieldName: 'name',
        }),
        fieldDisplayMode: FieldDisplayMode.FIELD,
      });
      const destination = {
        pageLayoutTabId: tab.pageLayoutTabId,
        position: { ...position, index: 1 },
      };

      expect(
        await runPageLayoutTool({
          toolName: 'update_page_layout_widget',
          toolArguments: { id: movedWidgetId, ...destination },
        }),
      ).toMatchObject(destination);
    } finally {
      for (const createdWidgetId of [widgetId, movedWidgetId]) {
        if (isDefined(createdWidgetId)) {
          await destroyOnePageLayoutWidget({
            expectToFail: false,
            input: { id: createdWidgetId },
          });
        }
      }
      await destroyOnePageLayoutTab({
        expectToFail: false,
        input: { id: tab.pageLayoutTabId },
      });
    }
  });

  it('should list each widget with its layout and field', async () => {
    const { layouts } = await runPageLayoutTool<ListRecordPageLayoutsResult>({
      toolName: 'list_record_page_layouts',
      toolArguments: { objectName: 'company' },
    });

    const listedWidgets = layouts
      .find(({ id }) => id === pageLayoutId)
      ?.tabs.flatMap(({ widgets }) => widgets);

    expect(listedWidgets).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: relatedRecordsWidgetId,
          layout: 'KANBAN',
          fieldName: 'opportunities',
        }),
        expect.objectContaining({
          id: cardWidgetId,
          layout: 'CARD',
          fieldName: 'opportunities',
        }),
      ]),
    );
    expect(listedWidgets?.map(({ id }) => id)).not.toContain(inactiveWidgetId);
  });

  const readLayoutTabs = async () => {
    const { layouts } = await runPageLayoutTool<ListRecordPageLayoutsResult>({
      toolName: 'list_record_page_layouts',
      toolArguments: { objectName: 'company' },
    });
    const layout = layouts.find(({ id }) => id === pageLayoutId);
    jestExpectToBeDefined(layout);
    return layout.tabs;
  };

  it('renames a populated tab and changes only its icon through MCP', async () => {
    const readTab = async () => {
      const tab = (await readLayoutTabs()).find(
        ({ id }) => id === pageLayoutTabId,
      );
      jestExpectToBeDefined(tab);
      return tab;
    };

    const before = await readTab();
    expect(before.widgets.map(({ id }) => id)).toContain(cardWidgetId);
    const title = 'Company overview';
    const icon = 'IconBuilding';
    await runPageLayoutTool({
      toolName: 'update_page_layout_tab',
      toolArguments: { id: pageLayoutTabId, title },
    });
    await runPageLayoutTool({
      toolName: 'update_page_layout_tab',
      toolArguments: { id: pageLayoutTabId, icon },
    });

    expect(await readTab()).toEqual({ ...before, title, icon });
  });

  it('moves a tab between two others through MCP', async () => {
    const createdIds: string[] = [];
    const createTab = async (position: number) => {
      const { pageLayoutTabId: id } = await runPageLayoutTool<{
        pageLayoutTabId: string;
      }>({
        toolName: 'create_page_layout_tab',
        toolArguments: { pageLayoutId, title: `Tab ${position}`, position },
      });
      createdIds.push(id);
      return id;
    };

    try {
      const first = await createTab(10);
      const last = await createTab(30);
      const before = await readLayoutTabs();
      expect(before.map(({ id }) => id)).toEqual([
        pageLayoutTabId,
        first,
        last,
      ]);

      expect(
        await runPageLayoutTool({
          toolName: 'update_page_layout_tab',
          toolArguments: { id: last, position: 5.5 },
        }),
      ).toMatchObject({ id: last, position: 5.5 });

      expect(await readLayoutTabs()).toEqual([
        before[0],
        { ...before[2], position: 5.5 },
        before[1],
      ]);
    } finally {
      for (const id of createdIds) {
        await destroyOnePageLayoutTab({ expectToFail: false, input: { id } });
      }
    }
  });

  it('reads the widget and returns a view ID the view tools can inspect', async () => {
    const { widget, view } = await runPageLayoutTool<GetPageLayoutWidgetResult>(
      {
        toolName: 'get_page_layout_widget',
        toolArguments: { id: relatedRecordsWidgetId },
      },
    );

    expect(widget).toMatchObject({
      id: relatedRecordsWidgetId,
      pageLayoutId,
      pageLayoutTabId,
      layout: 'KANBAN',
      configuration: { fieldDisplayMode: FieldDisplayMode.TABLE },
    });
    expect(widget.configuration).not.toHaveProperty('viewId');
    jestExpectToBeDefined(view);
    expect(view).toMatchObject({
      id: viewId,
      type: ViewType.KANBAN_WIDGET,
      mainGroupByFieldMetadataId: stageFieldMetadataId,
    });
    expect(view).not.toHaveProperty('overrides');

    const fields = await runPageLayoutTool({
      toolName: 'list_view_fields',
      toolArguments: { viewId: view.id },
    });
    expect(fields).toMatchObject({ viewFields: expect.any(Array) });
  });

  it('attaches a Fields widget to a dedicated view created through MCP', async () => {
    const { id } = await runPageLayoutTool<{ id: string }>({
      toolName: 'create_view',
      toolArguments: {
        name: `${NAME_PREFIX} company fields`,
        objectName: 'company',
        type: ViewType.FIELDS_WIDGET,
        icon: 'IconListDetails',
      },
    });
    let widgetId: string | undefined;
    try {
      const fieldsWidget = widgetArguments({
        type: WidgetType.FIELDS,
        configuration: {
          configurationType: WidgetConfigurationType.FIELDS,
          viewId: id,
        },
      });
      const added = await runPageLayoutTool<{ widgetId: string }>({
        toolName: 'create_page_layout_widget',
        toolArguments: fieldsWidget,
      });
      widgetId = added.widgetId;
      const { data: opportunityViews } = await findViews({
        objectMetadataId: await findObjectMetadataIdByName('opportunity'),
        gqlFields: 'id type',
        expectToFail: false,
      });
      const opportunityFields = opportunityViews.getViews.find(
        (view) => view.type === ViewType.FIELDS_WIDGET,
      );
      jestExpectToBeDefined(opportunityFields);
      const { errors } = await updateOnePageLayoutWidget({
        expectToFail: true,
        input: {
          id: widgetId,
          configuration: {
            configurationType: WidgetConfigurationType.FIELDS,
            viewId: opportunityFields.id,
            newFieldDefaultVisibility: true,
          },
        },
      });
      expect(errors).toEqual([
        expect.objectContaining({
          extensions: expect.objectContaining({
            userFriendlyMessage:
              'Choose a shared Fields widget view on the record page object.',
          }),
        }),
      ]);
      expect(
        await runPageLayoutTool<GetPageLayoutWidgetResult>({
          toolName: 'get_page_layout_widget',
          toolArguments: { id: widgetId },
        }),
      ).toMatchObject({
        widget: { configuration: { newFieldDefaultVisibility: true } },
        view: {
          id,
          type: ViewType.FIELDS_WIDGET,
          objectMetadataId: companyObjectMetadataId,
        },
      });
      expect(
        await executeToolThroughMcp({
          toolName: 'create_page_layout_widget',
          toolArguments: { ...fieldsWidget, objectName: 'opportunity' },
        }),
      ).toMatchObject({
        success: false,
        error: expect.stringContaining('record page for the selected object'),
      });
    } finally {
      if (isDefined(widgetId)) {
        await destroyOnePageLayoutWidget({
          expectToFail: false,
          input: { id: widgetId },
        });
      }
      await destroyOneView({ expectToFail: false, viewId: id });
    }
  });

  it('rejects binding the opportunities Kanban view to a company Fields widget', async () => {
    expect(
      await executeToolThroughMcp({
        toolName: 'create_page_layout_widget',
        toolArguments: widgetArguments({
          type: WidgetType.FIELDS,
          configuration: {
            configurationType: WidgetConfigurationType.FIELDS,
            viewId,
          },
        }),
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('Fields widget view'),
    });
  });

  it('updates a related-records layout and grouping with the same view, columns and current-record filter', async () => {
    const currentRecord = {
      isCurrentRecordSelected: true,
      selectedRecordIds: [],
    };
    const { id: pipelineViewId } = await runPageLayoutTool<{ id: string }>({
      toolName: 'upsert_complete_view',
      toolArguments: {
        name: NAME_PREFIX + ' pipeline',
        objectName: 'opportunity',
        type: ViewType.KANBAN_WIDGET,
        mainGroupByFieldName: 'stage',
        fields: [
          { fieldName: 'name', size: 240 },
          { fieldName: 'amount', size: 180 },
        ],
        filters: [
          {
            fieldName: 'company',
            operand: ViewFilterOperand.IS,
            value: currentRecord,
          },
        ],
      },
    });
    let widgetId: string | undefined;
    try {
      widgetId = await createFieldWidget({
        title: NAME_PREFIX + ' pipeline',
        row: 3,
        fieldMetadataId: await findFieldMetadataIdByName({
          objectMetadataId: companyObjectMetadataId,
          fieldName: 'opportunities',
        }),
        fieldDisplayMode: FieldDisplayMode.TABLE,
        widgetViewId: pipelineViewId,
      });
      const readWidget = () =>
        runPageLayoutTool<GetPageLayoutWidgetResult>({
          toolName: 'get_page_layout_widget',
          toolArguments: { id: widgetId },
        });
      const readFields = () =>
        runPageLayoutTool({
          toolName: 'list_view_fields',
          toolArguments: { viewId: pipelineViewId },
        });
      const readFilters = () =>
        runPageLayoutTool({
          toolName: 'list_view_filters',
          toolArguments: { viewId: pipelineViewId },
        });

      expect(await readWidget()).toMatchObject({
        widget: { layout: 'KANBAN' },
        view: { id: pipelineViewId, type: ViewType.KANBAN_WIDGET },
      });
      const fields = await readFields();
      const filters = await readFilters();
      expect(fields).toMatchObject({
        viewFields: [
          { fieldName: 'name', position: 0, size: 240 },
          { fieldName: 'amount', position: 1, size: 180 },
        ],
      });
      expect(filters).toMatchObject({
        viewFilters: [{ operand: ViewFilterOperand.IS, value: currentRecord }],
      });

      const updateView = (settings: UpdateWidgetViewSettings) =>
        runPageLayoutTool({
          toolName: 'update_page_layout_widget_view',
          toolArguments: { id: widgetId, ...settings },
        });

      await updateView({ type: ViewType.LIST_WIDGET });

      expect(await readWidget()).toMatchObject({
        widget: { layout: 'LIST' },
        view: { id: pipelineViewId, type: ViewType.LIST_WIDGET },
      });
      await updateView({ mainGroupByFieldMetadataId: null });
      expect((await readWidget()).view?.mainGroupByFieldMetadataId).toBeNull();

      await updateView({
        mainGroupByFieldMetadataId: stageFieldMetadataId,
        shouldHideEmptyGroups: true,
      });
      const groupedList = {
        id: pipelineViewId,
        type: ViewType.LIST_WIDGET,
        mainGroupByFieldMetadataId: stageFieldMetadataId,
      };
      expect((await readWidget()).view).toMatchObject({
        ...groupedList,
        shouldHideEmptyGroups: true,
      });

      await updateView({ shouldHideEmptyGroups: false });
      expect((await readWidget()).view).toMatchObject({
        ...groupedList,
        shouldHideEmptyGroups: false,
      });
      expect(await readFields()).toEqual(fields);
      expect(await readFilters()).toEqual(filters);
    } finally {
      if (isDefined(widgetId)) {
        await destroyOnePageLayoutWidget({
          expectToFail: false,
          input: { id: widgetId },
        });
      }
      await destroyOneView({ expectToFail: false, viewId: pipelineViewId });
    }
  });

  it.each([
    ['task', 'status', 'Group by field must belong to the view object'],
    ['opportunity', 'company', 'Widget group by field must be a select field'],
  ])(
    'rejects grouping an Opportunities widget by %s.%s',
    async (objectName, fieldName, message) => {
      const groupByFieldMetadataId = await findFieldMetadataIdByName({
        objectMetadataId: await findObjectMetadataIdByName(objectName),
        fieldName,
      });

      expect(
        await executeToolThroughMcp({
          toolName: 'update_page_layout_widget_view',
          toolArguments: {
            id: relatedRecordsWidgetId,
            mainGroupByFieldMetadataId: groupByFieldMetadataId,
          },
        }),
      ).toMatchObject({
        success: false,
        error: expect.stringContaining(message),
      });

      const { view } = await runPageLayoutTool<GetPageLayoutWidgetResult>({
        toolName: 'get_page_layout_widget',
        toolArguments: { id: relatedRecordsWidgetId },
      });
      expect(view?.mainGroupByFieldMetadataId).toBe(stageFieldMetadataId);
    },
  );

  it('restores a related-records view only when it is scoped to the current record', async () => {
    const updateDisplay = (displaySettings: Record<string, unknown>) =>
      executeToolThroughMcp({
        toolName: 'update_page_layout_widget',
        toolArguments: { id: relatedRecordsWidgetId, ...displaySettings },
      });
    const readWidget = () =>
      runPageLayoutTool<GetPageLayoutWidgetResult>({
        toolName: 'get_page_layout_widget',
        toolArguments: { id: relatedRecordsWidgetId },
      });

    expect(await readWidget()).toMatchObject({
      widget: { isUIEditable: true },
    });
    const card = await updateDisplay({
      fieldDisplayMode: FieldDisplayMode.CARD,
    });
    expect(card).toMatchObject({ success: true });
    expect(card.result).not.toHaveProperty('configuration.viewId');
    const renamed = await updateDisplay({
      title: NAME_PREFIX + ' opportunity cards',
    });
    expect(renamed).toMatchObject({ success: true });
    expect(renamed.result).not.toHaveProperty('configuration.viewId');
    expect(await readWidget()).toMatchObject({
      widget: { layout: 'CARD', isUIEditable: null },
      view: null,
    });

    const tableSettings = {
      fieldDisplayMode: FieldDisplayMode.TABLE,
      isUIEditable: false,
    };
    expect(await updateDisplay(tableSettings)).toMatchObject({
      success: false,
      error: expect.stringContaining('scoped to the current record'),
    });
    const opportunityObjectMetadataId =
      await findObjectMetadataIdByName('opportunity');
    const companyFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: opportunityObjectMetadataId,
      fieldName: 'company',
    });
    await createOneViewFilter({
      expectToFail: false,
      input: {
        viewId,
        fieldMetadataId: companyFieldMetadataId,
        operand: ViewFilterOperand.IS,
        value: JSON.stringify({
          isCurrentRecordSelected: true,
          selectedRecordIds: [],
        }),
      },
    });
    expect(await updateDisplay(tableSettings)).toMatchObject({ success: true });
    expect(await readWidget()).toMatchObject({
      widget: { layout: 'KANBAN', isUIEditable: false },
      view: { id: viewId, mainGroupByFieldMetadataId: stageFieldMetadataId },
    });
  });

  it.each([
    [
      { fieldDisplayMode: FieldDisplayMode.EDITOR },
      'supports these display modes',
    ],
    [{ isUIEditable: true }, 'Allow editing applies'],
    [
      {
        fieldDisplayMode: FieldDisplayMode.FIELD,
        type: WidgetType.RECORD_TABLE,
      },
      'configuration type',
    ],
  ] as const)(
    'rejects unsupported settings %j on a relation card',
    async (settings, message) => {
      expect(
        await executeToolThroughMcp({
          toolName: 'update_page_layout_widget',
          toolArguments: { id: cardWidgetId, ...settings },
        }),
      ).toMatchObject({
        success: false,
        error: expect.stringContaining(message),
      });
    },
  );

  it('applies Allow editing and record-table configuration in a single update', async () => {
    const { data } = await createOnePageLayoutWidget({
      expectToFail: false,
      input: {
        title: NAME_PREFIX + ' record table',
        type: WidgetType.RECORD_TABLE,
        pageLayoutTabId,
        position: {
          layoutMode: PageLayoutTabLayoutMode.GRID,
          row: 3,
          column: 0,
          rowSpan: 1,
          columnSpan: 1,
        },
        configuration: {
          configurationType: WidgetConfigurationType.RECORD_TABLE,
          viewId,
          recordLimit: 12,
        },
      },
    });
    const widgetId = data.createPageLayoutWidget.id;
    try {
      const updated = await runPageLayoutTool({
        toolName: 'update_page_layout_widget',
        toolArguments: {
          id: widgetId,
          isUIEditable: false,
          configuration: {
            configurationType: WidgetConfigurationType.RECORD_TABLE,
            viewId,
            recordLimit: 15,
          },
        },
      });
      expect(updated).toMatchObject({
        configuration: { viewId, recordLimit: 15, isUIEditable: false },
      });
      expect(
        await runPageLayoutTool({
          toolName: 'update_page_layout_widget',
          toolArguments: {
            id: widgetId,
            title: NAME_PREFIX + ' renamed table',
          },
        }),
      ).toMatchObject({
        configuration: { viewId, recordLimit: 15, isUIEditable: false },
      });
      expect(
        await runPageLayoutTool({
          toolName: 'get_page_layout_widget',
          toolArguments: { id: widgetId },
        }),
      ).toMatchObject({
        widget: { isUIEditable: false, configuration: { recordLimit: 15 } },
        view: { id: viewId },
      });
    } finally {
      await destroyOnePageLayoutWidget({
        expectToFail: false,
        input: { id: widgetId },
      });
    }
  });

  it('cannot switch the view layout of a card widget without an embedded view', async () => {
    expect(
      await executeToolThroughMcp({
        toolName: 'update_page_layout_widget_view',
        toolArguments: { id: cardWidgetId, type: ViewType.LIST_WIDGET },
      }),
    ).toMatchObject({ success: false });
    expect(
      await runPageLayoutTool({
        toolName: 'get_page_layout_widget',
        toolArguments: { id: cardWidgetId },
      }),
    ).toMatchObject({ widget: { layout: 'CARD' }, view: null });
  });

  it.each([
    {
      relation: 'opportunities',
      nestedRelation: undefined,
      filterField: 'company',
      filterRelationTarget: undefined,
    },
    {
      relation: 'people',
      nestedRelation: 'pointOfContactForOpportunities',
      filterField: 'pointOfContact',
      filterRelationTarget: 'company',
    },
  ])(
    'creates a view scoped to the open record when $relation switches to Table',
    async ({ relation, nestedRelation, filterField, filterRelationTarget }) => {
      const opportunityObjectMetadataId =
        await findObjectMetadataIdByName('opportunity');
      const personObjectMetadataId = await findObjectMetadataIdByName('person');
      const widgetId = await createFieldWidget({
        title: `${NAME_PREFIX} ${relation} without view`,
        row: 3,
        fieldMetadataId: await findFieldMetadataIdByName({
          objectMetadataId: companyObjectMetadataId,
          fieldName: relation,
        }),
        nestedRelationFieldMetadataId: isDefined(nestedRelation)
          ? await findFieldMetadataIdByName({
              objectMetadataId: personObjectMetadataId,
              fieldName: nestedRelation,
            })
          : undefined,
        fieldDisplayMode: isDefined(nestedRelation)
          ? FieldDisplayMode.TABLE
          : FieldDisplayMode.CARD,
      });
      const switchToTable = () =>
        runPageLayoutTool<{ configuration: { viewId: string } }>({
          toolName: 'update_page_layout_widget',
          toolArguments: {
            id: widgetId,
            fieldDisplayMode: FieldDisplayMode.TABLE,
          },
        });
      let createdViewId: string | undefined;

      try {
        createdViewId = (await switchToTable()).configuration.viewId;
        expect((await switchToTable()).configuration.viewId).toBe(
          createdViewId,
        );

        const { viewFields } = await runPageLayoutTool<{
          viewFields: { fieldMetadataId: string; position: number }[];
        }>({
          toolName: 'list_view_fields',
          toolArguments: { viewId: createdViewId },
        });
        expect(viewFields).toContainEqual(
          expect.objectContaining({
            fieldMetadataId: await findFieldMetadataIdByName({
              objectMetadataId: opportunityObjectMetadataId,
              fieldName: 'name',
            }),
            position: 0,
          }),
        );

        const { data } = await findViewFilters({
          viewId: createdViewId,
          expectToFail: false,
          gqlFields:
            'fieldMetadataId operand value relationTargetFieldMetadataId',
        });
        expect(data.getViewFilters).toEqual([
          {
            fieldMetadataId: await findFieldMetadataIdByName({
              objectMetadataId: opportunityObjectMetadataId,
              fieldName: filterField,
            }),
            operand: ViewFilterOperand.IS,
            value: expect.anything(),
            relationTargetFieldMetadataId: isDefined(filterRelationTarget)
              ? await findFieldMetadataIdByName({
                  objectMetadataId: personObjectMetadataId,
                  fieldName: filterRelationTarget,
                })
              : null,
          },
        ]);
        expect(
          isCurrentRecordViewFilter({
            value: data.getViewFilters[0].value,
            isExclusiveSelectionRequired: true,
          }),
        ).toBe(true);

        const [scopeFilter] = data.getViewFilters;
        const replaceFilters = async (filters: Record<string, unknown>[]) => {
          await runPageLayoutTool({
            toolName: 'upsert_complete_view',
            toolArguments: { id: createdViewId, filters },
          });

          return (
            await findViewFilters({
              viewId: createdViewId,
              expectToFail: false,
              gqlFields: 'fieldMetadataId operand',
            })
          ).data.getViewFilters;
        };

        expect(
          await replaceFilters([
            {
              fieldMetadataId: scopeFilter.fieldMetadataId,
              operand: ViewFilterOperand.IS,
              value: scopeFilter.value,
            },
            {
              fieldName: 'name',
              operand: ViewFilterOperand.CONTAINS,
              value: 'Renewal',
            },
          ]),
        ).toHaveLength(2);
        expect(await replaceFilters([])).toEqual([
          {
            fieldMetadataId: scopeFilter.fieldMetadataId,
            operand: ViewFilterOperand.IS,
          },
        ]);
      } finally {
        await destroyOnePageLayoutWidget({
          expectToFail: false,
          input: { id: widgetId },
        });
        if (isDefined(createdViewId)) {
          await destroyOneView({ expectToFail: false, viewId: createdViewId });
        }
      }
    },
  );

  it('creates a Related Records widget with columns and a current-record filter through the attachment morph relation', async () => {
    const attachmentWidget = (
      fieldDisplayMode: FieldDisplayMode.CARD | FieldDisplayMode.TABLE,
    ) =>
      widgetArguments({
        type: WidgetType.FIELD,
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldName: 'attachments',
          fieldDisplayMode,
        },
      });
    expect(
      await executeToolThroughMcp({
        toolName: 'create_page_layout_widget',
        toolArguments: attachmentWidget(FieldDisplayMode.TABLE),
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('Add the relation field in CARD mode'),
    });
    const { widgetId } = await runPageLayoutTool<{ widgetId: string }>({
      toolName: 'create_page_layout_widget',
      toolArguments: attachmentWidget(FieldDisplayMode.CARD),
    });
    let createdViewId: string | undefined;

    try {
      await runPageLayoutTool({
        toolName: 'update_page_layout_widget',
        toolArguments: {
          id: widgetId,
          fieldDisplayMode: FieldDisplayMode.TABLE,
        },
      });
      const { view } = await runPageLayoutTool<GetPageLayoutWidgetResult>({
        toolName: 'get_page_layout_widget',
        toolArguments: { id: widgetId },
      });
      jestExpectToBeDefined(view);
      createdViewId = view.id;
      expect(view).toMatchObject({
        type: ViewType.TABLE_WIDGET,
        objectMetadataId: await findObjectMetadataIdByName('attachment'),
      });
      const { viewFields } = await runPageLayoutTool<{
        viewFields: { isVisible: boolean }[];
      }>({
        toolName: 'list_view_fields',
        toolArguments: { viewId: view.id },
      });
      expect(viewFields.some(({ isVisible }) => isVisible)).toBe(true);
      const { data } = await findViewFilters({
        viewId: createdViewId,
        expectToFail: false,
        gqlFields: 'fieldMetadataId value operand',
      });
      expect(data.getViewFilters).toHaveLength(1);
      expect(data.getViewFilters[0].operand).toBe(ViewFilterOperand.IS);
      expect(
        isCurrentRecordViewFilter({
          value: data.getViewFilters[0].value,
          isExclusiveSelectionRequired: true,
        }),
      ).toBe(true);
      const filterField = await getAppProviderByClassName<DataSource>(
        'DataSource',
      )
        .getRepository<FieldMetadataEntity>('FieldMetadataEntity')
        .findOneByOrFail({ id: data.getViewFilters[0].fieldMetadataId });

      expect(filterField.morphId).toBe(filterField.universalIdentifier);
    } finally {
      await destroyOnePageLayoutWidget({
        expectToFail: false,
        input: { id: widgetId },
      });
      if (isDefined(createdViewId)) {
        await destroyOneView({ expectToFail: false, viewId: createdViewId });
      }
    }
  });

  it('creates no view when the widget update is rejected', async () => {
    const opportunityObjectMetadataId =
      await findObjectMetadataIdByName('opportunity');
    const listViewIds = async () =>
      (
        await findViews({
          objectMetadataId: opportunityObjectMetadataId,
          gqlFields: 'id',
          expectToFail: false,
        })
      ).data.getViews.map(({ id }) => id);
    const viewIdsBefore = await listViewIds();

    expect(
      await executeToolThroughMcp({
        toolName: 'update_page_layout_widget',
        toolArguments: {
          id: cardWidgetId,
          fieldDisplayMode: FieldDisplayMode.TABLE,
          type: WidgetType.RECORD_TABLE,
        },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('configuration type'),
    });
    expect(await listViewIds()).toEqual(viewIdsBefore);
  });

  it('hides an active widget when its tab is deactivated by an override', async () => {
    const tabs = getAppProviderByClassName<DataSource>(
      'DataSource',
    ).getRepository<PageLayoutTabEntity>('PageLayoutTabEntity');
    const tab = await tabs.findOneOrFail({
      where: { id: pageLayoutTabId },
      relations: { application: true },
    });
    const cache = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );
    const refreshTabs = () =>
      cache.invalidateAndRecompute(tab.workspaceId, ['flatPageLayoutTabMaps']);

    try {
      await tabs.update(tab.id, {
        overrides: {
          [tab.application.universalIdentifier]: { isActive: false },
        },
      });
      await refreshTabs();

      expect(
        await executeToolThroughMcp({
          toolName: 'get_page_layout_widget',
          toolArguments: { id: cardWidgetId },
        }),
      ).toMatchObject({
        success: false,
        error: 'PAGE_LAYOUT_WIDGET_NOT_FOUND',
      });
      expect(
        await executeToolThroughMcp({
          toolName: 'update_page_layout_widget',
          toolArguments: {
            id: cardWidgetId,
            fieldDisplayMode: FieldDisplayMode.FIELD,
          },
        }),
      ).toMatchObject({
        success: false,
        error: 'Page layout widget not found.',
      });
    } finally {
      await tabs.update(tab.id, { overrides: tab.overrides });
      await refreshTabs();
    }
  });

  it('creates a tab with an icon, deletes it for good and cannot reset a custom layout', async () => {
    const tab = await runPageLayoutTool<{
      pageLayoutTabId: string;
      icon: string;
    }>({
      toolName: 'create_page_layout_tab',
      toolArguments: {
        pageLayoutId,
        title: `${NAME_PREFIX} starred`,
        icon: 'IconStar',
      },
    });
    expect(tab.icon).toBe('IconStar');

    expect(
      await runPageLayoutTool({
        toolName: 'delete_page_layout_tab',
        toolArguments: { id: tab.pageLayoutTabId },
      }),
    ).toMatchObject({ id: tab.pageLayoutTabId, isDeactivated: false });
    const { layouts } = await runPageLayoutTool<ListRecordPageLayoutsResult>({
      toolName: 'list_record_page_layouts',
      toolArguments: { objectName: 'company' },
    });
    expect(
      layouts.find(({ id }) => id === pageLayoutId)?.tabs.map(({ id }) => id),
    ).not.toContain(tab.pageLayoutTabId);

    expect(
      await executeToolThroughMcp({
        toolName: 'reset_page_layout',
        toolArguments: { target: 'PAGE_LAYOUT', id: pageLayoutId },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('cannot be reset to default'),
    });
  });

  it('hides a standard widget and tab, and reset_page_layout brings them back', async () => {
    const readStandardTabs = async () => {
      const { layouts } = await runPageLayoutTool<ListRecordPageLayoutsResult>({
        toolName: 'list_record_page_layouts',
        toolArguments: { objectName: 'company' },
      });
      const standardLayout = layouts.find(({ id }) => id !== pageLayoutId);
      jestExpectToBeDefined(standardLayout);

      return standardLayout.tabs;
    };
    const tabsBefore = await readStandardTabs();
    const tab = tabsBefore.slice(1).find(({ widgets }) => widgets.length > 0);
    jestExpectToBeDefined(tab);
    const [widget] = tab.widgets;
    const resetTab = () =>
      runPageLayoutTool({
        toolName: 'reset_page_layout',
        toolArguments: { target: 'PAGE_LAYOUT_TAB', id: tab.id },
      });

    try {
      expect(
        await runPageLayoutTool({
          toolName: 'delete_page_layout_widget',
          toolArguments: { id: widget.id },
        }),
      ).toMatchObject({ isDeactivated: true });
      expect(
        (await readStandardTabs())
          .find(({ id }) => id === tab.id)
          ?.widgets.map(({ id }) => id),
      ).not.toContain(widget.id);

      await resetTab();
      expect(await readStandardTabs()).toEqual(tabsBefore);

      expect(
        await runPageLayoutTool({
          toolName: 'delete_page_layout_tab',
          toolArguments: { id: tab.id },
        }),
      ).toMatchObject({ id: tab.id, isDeactivated: true });
      expect((await readStandardTabs()).map(({ id }) => id)).not.toContain(
        tab.id,
      );

      expect(await resetTab()).toMatchObject({
        target: 'PAGE_LAYOUT_TAB',
        id: tab.id,
      });
      expect(await readStandardTabs()).toEqual(tabsBefore);
    } finally {
      await executeToolThroughMcp({
        toolName: 'reset_page_layout',
        toolArguments: { target: 'PAGE_LAYOUT_TAB', id: tab.id },
      });
    }
  });

  it('does not return an inactive widget by ID', async () => {
    expect(
      await executeToolThroughMcp({
        toolName: 'get_page_layout_widget',
        toolArguments: { id: inactiveWidgetId },
      }),
    ).toMatchObject({ success: false });
  });
});
