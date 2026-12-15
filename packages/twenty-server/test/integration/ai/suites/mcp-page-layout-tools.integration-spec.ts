import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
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
import { type GetPageLayoutTool } from 'src/engine/metadata-modules/page-layout/tools/get-page-layout.tool';
import { type PageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-tool-output.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type GetWidgetDataTool } from 'src/modules/dashboard/tools/get-widget-data.tool';

const NAME_PREFIX = 'MCP page layout tools';

type GetWidgetDataResult = {
  widget: PageLayoutWidgetToolOutput & {
    pageLayoutId: string;
    pageLayoutTabId: string;
    isUIEditable: boolean;
  };
  view: { id: string; mainGroupByFieldMetadataId: string | null } | null;
};

type GetPageLayoutResult = NonNullable<
  Awaited<ReturnType<GetPageLayoutTool['execute']>>['result']
>;

type PageLayoutTab = GetPageLayoutResult['tabs'][number];

type SaveTabInput = Record<string, unknown> & { id?: string };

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

  const gridPosition = (row: number) => ({
    layoutMode: PageLayoutTabLayoutMode.GRID as const,
    row,
    column: 0,
    rowSpan: 1,
    columnSpan: 1,
  });

  const readTabs = async (id = pageLayoutId) =>
    (
      await runPageLayoutTool<GetPageLayoutResult>({
        toolName: 'get_page_layout',
        toolArguments: { id },
      })
    ).tabs;

  const savePageLayout = (toolArguments: Record<string, unknown>) =>
    executeToolThroughMcp<GetPageLayoutResult>({
      toolName: 'save_page_layout',
      toolArguments: { id: pageLayoutId, ...toolArguments },
    });

  // Sends every current tab by id, so only the given tab changes
  const saveTabs = async ({
    id = pageLayoutId,
    changeTabs,
  }: {
    id?: string;
    changeTabs: (tabs: PageLayoutTab[]) => SaveTabInput[];
  }) =>
    executeToolThroughMcp<GetPageLayoutResult>({
      toolName: 'save_page_layout',
      toolArguments: { id, tabs: changeTabs(await readTabs(id)) },
    });

  const keepTabs = (tabs: PageLayoutTab[]) => tabs.map(({ id }) => ({ id }));

  const saveWidget = async (
    widgetId: string,
    change: Record<string, unknown>,
  ) =>
    saveTabs({
      changeTabs: (tabs) =>
        tabs.map((tab) =>
          tab.widgets.some(({ id }) => id === widgetId)
            ? {
                id: tab.id,
                widgets: tab.widgets.map(({ id }) =>
                  id === widgetId ? { id, ...change } : { id },
                ),
              }
            : { id: tab.id },
        ),
    });

  const addWidgetToGridTab = (widget: Record<string, unknown>) =>
    saveTabs({
      changeTabs: (tabs) =>
        tabs.map((tab) =>
          tab.id === pageLayoutTabId
            ? {
                id: tab.id,
                widgets: [
                  ...tab.widgets.map(({ id }) => ({ id })),
                  { position: gridPosition(3), ...widget },
                ],
              }
            : { id: tab.id },
        ),
    });

  const findWidgetIdByTitle = (
    pageLayout: GetPageLayoutResult | undefined,
    title: string,
  ) => {
    const widget = pageLayout?.tabs
      .flatMap(({ widgets }) => widgets)
      .find((candidate) => candidate.title === title);

    jestExpectToBeDefined(widget);

    return widget.id;
  };

  const destroyWidget = async (widgetId: string | undefined) => {
    if (isDefined(widgetId)) {
      await destroyOnePageLayoutWidget({
        expectToFail: false,
        input: { id: widgetId },
      });
    }
  };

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
        position: gridPosition(row),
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

    const saved = await savePageLayout({
      tabs: [
        {
          title: `${NAME_PREFIX} tab`,
          layoutMode: PageLayoutTabLayoutMode.GRID,
          widgets: [
            {
              title: `${NAME_PREFIX} opportunity cards`,
              type: WidgetType.FIELD,
              position: gridPosition(1),
              configuration: {
                configurationType: WidgetConfigurationType.FIELD,
                fieldName: 'opportunities',
                fieldDisplayMode: FieldDisplayMode.CARD,
              },
            },
          ],
        },
      ],
    });

    expect(saved.error).toBeUndefined();
    jestExpectToBeDefined(saved.result);
    pageLayoutTabId = saved.result.tabs[0].id;
    cardWidgetId = saved.result.tabs[0].widgets[0].id;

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
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: pageLayoutId },
    });
    await destroyOneView({ expectToFail: false, viewId });
  });

  it('adds a tab, places a widget by list index and moves another into it', async () => {
    const saved = await saveTabs({
      changeTabs: (tabs) => [
        ...keepTabs(tabs),
        {
          title: `${NAME_PREFIX} details`,
          widgets: [
            {
              title: 'Company name',
              type: WidgetType.FIELD,
              position: {
                layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
                index: 0,
              },
              configuration: {
                configurationType: WidgetConfigurationType.FIELD,
                fieldName: 'name',
                fieldDisplayMode: FieldDisplayMode.FIELD,
              },
            },
          ],
        },
      ],
    });

    expect(saved.error).toBeUndefined();

    const detailsTab = saved.result?.tabs.find(
      ({ title }) => title === `${NAME_PREFIX} details`,
    );

    jestExpectToBeDefined(detailsTab);
    expect(detailsTab.layoutMode).toBe(PageLayoutTabLayoutMode.VERTICAL_LIST);

    const movedWidgetId = await createFieldWidget({
      title: 'Moved',
      row: 20,
      fieldMetadataId: await findFieldMetadataIdByName({
        objectMetadataId: companyObjectMetadataId,
        fieldName: 'name',
      }),
      fieldDisplayMode: FieldDisplayMode.FIELD,
    });
    const destination = {
      layoutMode: PageLayoutTabLayoutMode.VERTICAL_LIST,
      index: 1,
    };

    try {
      const moved = await saveTabs({
        changeTabs: (tabs) =>
          tabs.map((tab) => {
            if (tab.id === pageLayoutTabId) {
              return {
                id: tab.id,
                widgets: tab.widgets
                  .filter(({ id }) => id !== movedWidgetId)
                  .map(({ id }) => ({ id })),
              };
            }

            return tab.id === detailsTab.id
              ? {
                  id: tab.id,
                  widgets: [
                    ...tab.widgets.map(({ id }) => ({ id })),
                    { id: movedWidgetId, position: destination },
                  ],
                }
              : { id: tab.id };
          }),
      });

      expect(moved.error).toBeUndefined();
      expect(
        await runPageLayoutTool<GetWidgetDataResult>({
          toolName: 'get_widget_data',
          toolArguments: { widgetId: movedWidgetId },
        }),
      ).toMatchObject({
        widget: { pageLayoutTabId: detailsTab.id, position: destination },
      });
    } finally {
      expect(
        (
          await saveTabs({
            changeTabs: (tabs) =>
              keepTabs(tabs).filter(({ id }) => id !== detailsTab.id),
          })
        ).error,
      ).toBeUndefined();
    }
  });

  it('should list each widget with its layout and field', async () => {
    const listedWidgets = (await readTabs()).flatMap(({ widgets }) => widgets);

    expect(listedWidgets).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: relatedRecordsWidgetId,
          layout: 'KANBAN',
          configuration: expect.objectContaining({
            fieldName: 'opportunities',
          }),
        }),
        expect.objectContaining({
          id: cardWidgetId,
          layout: 'CARD',
          configuration: expect.objectContaining({
            fieldName: 'opportunities',
          }),
        }),
      ]),
    );
    expect(listedWidgets.map(({ id }) => id)).not.toContain(inactiveWidgetId);
  });

  it('renames a populated tab and changes only its icon', async () => {
    const readTab = async () => {
      const tab = (await readTabs()).find(({ id }) => id === pageLayoutTabId);

      jestExpectToBeDefined(tab);

      return tab;
    };
    const changeTab = (change: Record<string, unknown>) =>
      saveTabs({
        changeTabs: (tabs) =>
          tabs.map(({ id }) =>
            id === pageLayoutTabId ? { id, ...change } : { id },
          ),
      });

    const before = await readTab();
    const title = 'Company overview';
    const icon = 'IconBuilding';

    expect(before.widgets.map(({ id }) => id)).toContain(cardWidgetId);
    expect((await changeTab({ title })).error).toBeUndefined();
    expect((await changeTab({ icon })).error).toBeUndefined();
    expect(await readTab()).toEqual({ ...before, title, icon });
  });

  it('reorders tabs by their order in the list', async () => {
    const added = await saveTabs({
      changeTabs: (tabs) => [
        ...keepTabs(tabs),
        { title: 'Second' },
        { title: 'Third' },
      ],
    });

    expect(added.error).toBeUndefined();
    jestExpectToBeDefined(added.result);

    const [first, second, third] = added.result.tabs;

    try {
      expect(
        (await savePageLayout({ dryRun: true, tabs: [{ id: first.id }] }))
          .result,
      ).toMatchObject({
        dryRun: true,
        changes: { tabs: { removed: ['Second', 'Third'] } },
      });

      const reordered = await savePageLayout({
        tabs: [{ id: first.id }, { id: third.id }, { id: second.id }],
      });

      expect(reordered.error).toBeUndefined();
      expect((await readTabs()).map(({ id }) => id)).toEqual([
        first.id,
        third.id,
        second.id,
      ]);
    } finally {
      await savePageLayout({ tabs: [{ id: first.id }] });
    }
  });

  it('reads the widget and returns a view ID the view tools can inspect', async () => {
    const { widget, view } = await runPageLayoutTool<GetWidgetDataResult>({
      toolName: 'get_widget_data',
      toolArguments: { widgetId: relatedRecordsWidgetId },
    });

    expect(widget).toMatchObject({
      id: relatedRecordsWidgetId,
      pageLayoutId,
      pageLayoutTabId,
      layout: 'KANBAN',
      configuration: { fieldDisplayMode: FieldDisplayMode.TABLE, viewId },
    });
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

  it('attaches a Fields widget to a dedicated view', async () => {
    const { id } = await runPageLayoutTool<{ id: string }>({
      toolName: 'create_view',
      toolArguments: {
        name: `${NAME_PREFIX} company fields`,
        objectName: 'company',
        type: ViewType.FIELDS_WIDGET,
        icon: 'IconListDetails',
      },
    });
    const fieldsWidget = {
      title: `${NAME_PREFIX} fields`,
      type: WidgetType.FIELDS,
      configuration: {
        configurationType: WidgetConfigurationType.FIELDS,
        viewId: id,
        newFieldDefaultVisibility: true,
      },
    };
    let widgetId: string | undefined;

    try {
      expect(
        await addWidgetToGridTab({
          ...fieldsWidget,
          objectName: 'opportunity',
        }),
      ).toMatchObject({
        success: false,
        error: expect.stringContaining("record page's own object"),
      });

      const added = await addWidgetToGridTab(fieldsWidget);

      expect(added.error).toBeUndefined();
      widgetId = findWidgetIdByTitle(added.result, fieldsWidget.title);
      expect(
        await runPageLayoutTool<GetWidgetDataResult>({
          toolName: 'get_widget_data',
          toolArguments: { widgetId },
        }),
      ).toMatchObject({
        widget: { configuration: { newFieldDefaultVisibility: true } },
        view: {
          id,
          type: ViewType.FIELDS_WIDGET,
          objectMetadataId: companyObjectMetadataId,
        },
      });
    } finally {
      await destroyWidget(widgetId);
      await destroyOneView({ expectToFail: false, viewId: id });
    }
  });

  it('rejects binding the opportunities Kanban view to a company Fields widget', async () => {
    expect(
      await addWidgetToGridTab({
        title: `${NAME_PREFIX} wrong fields`,
        type: WidgetType.FIELDS,
        configuration: {
          configurationType: WidgetConfigurationType.FIELDS,
          viewId,
        },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('Fields widget view'),
    });
  });

  it('restores a related-records view only when it is scoped to the current record', async () => {
    const updateDisplay = (configuration: Record<string, unknown>) =>
      saveWidget(relatedRecordsWidgetId, {
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          ...configuration,
        },
      });
    const readWidget = () =>
      runPageLayoutTool<GetWidgetDataResult>({
        toolName: 'get_widget_data',
        toolArguments: { widgetId: relatedRecordsWidgetId },
      });

    expect(await readWidget()).toMatchObject({
      widget: { isUIEditable: true },
    });
    expect(
      await updateDisplay({ fieldDisplayMode: FieldDisplayMode.CARD }),
    ).toMatchObject({ success: true });
    expect(
      await saveWidget(relatedRecordsWidgetId, {
        title: `${NAME_PREFIX} opportunity board as cards`,
      }),
    ).toMatchObject({ success: true });
    expect(await readWidget()).toMatchObject({
      widget: { layout: 'CARD', isUIEditable: null },
      view: null,
    });

    const tableSettings = {
      fieldDisplayMode: FieldDisplayMode.TABLE,
      viewId,
      isUIEditable: false,
    };

    expect(await updateDisplay(tableSettings)).toMatchObject({
      success: false,
      error: expect.stringContaining('scoped to the current record'),
    });

    const opportunityObjectMetadataId =
      await findObjectMetadataIdByName('opportunity');

    await createOneViewFilter({
      expectToFail: false,
      input: {
        viewId,
        fieldMetadataId: await findFieldMetadataIdByName({
          objectMetadataId: opportunityObjectMetadataId,
          fieldName: 'company',
        }),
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
  ] as const)(
    'rejects unsupported settings %j on a relation card',
    async (settings, message) => {
      expect(
        await saveWidget(cardWidgetId, {
          configuration: {
            configurationType: WidgetConfigurationType.FIELD,
            ...settings,
          },
        }),
      ).toMatchObject({
        success: false,
        error: expect.stringContaining(message),
      });
    },
  );

  it('rejects a widget whose type does not match its configuration, creating no view', async () => {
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
      await saveWidget(cardWidgetId, {
        type: WidgetType.RECORD_TABLE,
        configuration: {
          configurationType: WidgetConfigurationType.FIELD,
          fieldDisplayMode: FieldDisplayMode.TABLE,
        },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('configuration type'),
    });
    expect(await listViewIds()).toEqual(viewIdsBefore);
  });

  it('applies Allow editing and record-table configuration in a single update', async () => {
    const added = await addWidgetToGridTab({
      title: `${NAME_PREFIX} record table`,
      type: WidgetType.RECORD_TABLE,
      objectName: 'opportunity',
      configuration: {
        configurationType: WidgetConfigurationType.RECORD_TABLE,
        viewId,
        recordLimit: 12,
      },
    });

    expect(added.error).toBeUndefined();

    const widgetId = findWidgetIdByTitle(
      added.result,
      `${NAME_PREFIX} record table`,
    );

    try {
      expect(
        await saveWidget(widgetId, {
          configuration: {
            configurationType: WidgetConfigurationType.RECORD_TABLE,
            recordLimit: 15,
            isUIEditable: false,
          },
        }),
      ).toMatchObject({ success: true });
      expect(
        await saveWidget(widgetId, { title: `${NAME_PREFIX} renamed table` }),
      ).toMatchObject({ success: true });
      expect(
        await runPageLayoutTool({
          toolName: 'get_widget_data',
          toolArguments: { widgetId },
        }),
      ).toMatchObject({
        widget: {
          title: `${NAME_PREFIX} renamed table`,
          isUIEditable: false,
          configuration: { viewId, recordLimit: 15 },
        },
        view: { id: viewId },
      });
    } finally {
      await destroyWidget(widgetId);
    }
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
      const switchToTable = async () => {
        const saved = await saveWidget(widgetId, {
          configuration: {
            configurationType: WidgetConfigurationType.FIELD,
            fieldDisplayMode: FieldDisplayMode.TABLE,
          },
        });

        expect(saved.error).toBeUndefined();

        const { view } = await runPageLayoutTool<GetWidgetDataResult>({
          toolName: 'get_widget_data',
          toolArguments: { widgetId },
        });

        jestExpectToBeDefined(view);

        return view.id;
      };
      let createdViewId: string | undefined;

      try {
        createdViewId = await switchToTable();
        expect(await switchToTable()).toBe(createdViewId);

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
      } finally {
        await destroyWidget(widgetId);
        if (isDefined(createdViewId)) {
          await destroyOneView({ expectToFail: false, viewId: createdViewId });
        }
      }
    },
  );

  it('adds a Related Records table with columns and a current-record filter through the attachment morph relation', async () => {
    const title = `${NAME_PREFIX} attachments`;
    const added = await addWidgetToGridTab({
      title,
      type: WidgetType.FIELD,
      configuration: {
        configurationType: WidgetConfigurationType.FIELD,
        fieldName: 'attachments',
        fieldDisplayMode: FieldDisplayMode.TABLE,
      },
    });

    expect(added.error).toBeUndefined();

    const widgetId = findWidgetIdByTitle(added.result, title);
    let createdViewId: string | undefined;

    try {
      const { view } = await runPageLayoutTool<GetWidgetDataResult>({
        toolName: 'get_widget_data',
        toolArguments: { widgetId },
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
      await destroyWidget(widgetId);
      if (isDefined(createdViewId)) {
        await destroyOneView({ expectToFail: false, viewId: createdViewId });
      }
    }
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
          toolName: 'get_widget_data',
          toolArguments: { widgetId: cardWidgetId },
        }),
      ).toMatchObject({
        success: false,
        error: 'PAGE_LAYOUT_WIDGET_NOT_FOUND',
      });
      expect(
        await savePageLayout({
          tabs: [{ id: pageLayoutTabId }],
        }),
      ).toMatchObject({
        success: false,
        error: expect.stringContaining('not an active tab'),
      });
    } finally {
      await tabs.update(tab.id, { overrides: tab.overrides });
      await refreshTabs();
    }
  });

  it('deletes a custom tab for good and cannot reset a custom layout', async () => {
    const title = `${NAME_PREFIX} starred`;
    const added = await saveTabs({
      changeTabs: (tabs) => [...keepTabs(tabs), { title, icon: 'IconStar' }],
    });
    const starredTab = added.result?.tabs.find((tab) => tab.title === title);

    jestExpectToBeDefined(starredTab);
    expect(starredTab.icon).toBe('IconStar');

    expect(
      await saveTabs({
        changeTabs: (tabs) =>
          keepTabs(tabs).filter(({ id }) => id !== starredTab.id),
      }),
    ).toMatchObject({ success: true });

    const tabRows = getAppProviderByClassName<DataSource>(
      'DataSource',
    ).getRepository<PageLayoutTabEntity>('PageLayoutTabEntity');

    expect(await tabRows.findOneBy({ id: starredTab.id })).toBeNull();
    expect(
      await executeToolThroughMcp({
        toolName: 'reset_page_layout',
        toolArguments: { target: 'PAGE_LAYOUT', id: pageLayoutId },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('cannot be reset to default'),
    });
    expect(
      await executeToolThroughMcp({
        toolName: 'delete_page_layout',
        toolArguments: { id: '20202020-0000-4000-8000-000000000000' },
      }),
    ).toMatchObject({ success: false });
  });

  it('hides a standard widget and tab, and reset_page_layout brings them back', async () => {
    const { pageLayouts } = await runPageLayoutTool<{
      pageLayouts: { id: string }[];
    }>({
      toolName: 'list_page_layouts',
      toolArguments: { type: 'RECORD_PAGE', objectName: 'company' },
    });
    const standardLayoutId = pageLayouts.find(
      ({ id }) => id !== pageLayoutId,
    )?.id;

    jestExpectToBeDefined(standardLayoutId);

    const tabsBefore = await readTabs(standardLayoutId);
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
        await executeToolThroughMcp({
          toolName: 'delete_page_layout',
          toolArguments: { id: standardLayoutId },
        }),
      ).toMatchObject({
        success: false,
        error: expect.stringContaining('ships with an app'),
      });

      expect(
        await saveTabs({
          id: standardLayoutId,
          changeTabs: (tabs) =>
            tabs.map(({ id, widgets }) =>
              id === tab.id
                ? {
                    id,
                    widgets: widgets
                      .filter(({ id: widgetId }) => widgetId !== widget.id)
                      .map(({ id: widgetId }) => ({ id: widgetId })),
                  }
                : { id },
            ),
        }),
      ).toMatchObject({ success: true });
      expect(
        (await readTabs(standardLayoutId))
          .find(({ id }) => id === tab.id)
          ?.widgets.map(({ id }) => id),
      ).not.toContain(widget.id);

      await resetTab();
      expect(await readTabs(standardLayoutId)).toEqual(tabsBefore);

      expect(
        await saveTabs({
          id: standardLayoutId,
          changeTabs: (tabs) =>
            keepTabs(tabs).filter(({ id }) => id !== tab.id),
        }),
      ).toMatchObject({ success: true });
      expect(
        (await readTabs(standardLayoutId)).map(({ id }) => id),
      ).not.toContain(tab.id);

      expect(await resetTab()).toMatchObject({
        target: 'PAGE_LAYOUT_TAB',
        id: tab.id,
      });
      expect(await readTabs(standardLayoutId)).toEqual(tabsBefore);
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
        toolName: 'get_widget_data',
        toolArguments: { widgetId: inactiveWidgetId },
      }),
    ).toMatchObject({ success: false });
  });
});
