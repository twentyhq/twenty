import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { destroyOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/destroy-one-page-layout-tab.util';
import { createOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/create-one-page-layout-widget.util';
import { destroyOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/destroy-one-page-layout-widget.util';
import { updateOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/update-one-page-layout-widget.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { findViewFilters } from 'test/integration/metadata/suites/view-filter/utils/find-view-filters.util';
import { createOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/create-one-view-filter.util';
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
import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { type PageLayoutTabEntity } from 'src/engine/metadata-modules/page-layout-tab/entities/page-layout-tab.entity';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type GetPageLayoutWidgetTool } from 'src/engine/metadata-modules/page-layout/tools/get-page-layout-widget.tool';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const NAME_PREFIX = 'MCP page layout tools';

type GetPageLayoutWidgetResult = NonNullable<
  Awaited<ReturnType<GetPageLayoutWidgetTool['execute']>>['result']
>;

type ListedRecordPageLayout = {
  id: string;
  tabs: {
    widgets: { id: string; layout: string | null; fieldName: string | null }[];
  }[];
};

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

  expect(output).toMatchObject({ success: true });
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
  let createdViewId: string | undefined;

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

    const { data: tabData } = await createOnePageLayoutTab({
      expectToFail: false,
      input: { title: `${NAME_PREFIX} tab`, pageLayoutId },
    });

    pageLayoutTabId = tabData.createPageLayoutTab.id;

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
    cardWidgetId = await createFieldWidget({
      title: `${NAME_PREFIX} opportunities cards`,
      row: 1,
      fieldMetadataId: opportunitiesFieldMetadataId,
      fieldDisplayMode: FieldDisplayMode.CARD,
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
    if (isDefined(createdViewId)) {
      await destroyOneView({ expectToFail: false, viewId: createdViewId });
    }
    await destroyOnePageLayoutTab({
      expectToFail: false,
      input: { id: pageLayoutTabId },
    });
    await destroyOnePageLayout({
      expectToFail: false,
      input: { id: pageLayoutId },
    });
  });

  it('should list each widget with its layout and field', async () => {
    const { layouts } = await runPageLayoutTool<{
      layouts: ListedRecordPageLayout[];
    }>({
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
  it('reads the widget and returns a view ID the view tools can inspect', async () => {
    const { widget, view } = await runPageLayoutTool<GetPageLayoutWidgetResult>(
      {
        toolName: 'get_page_layout_widget',
        toolArguments: { widgetId: relatedRecordsWidgetId },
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
      toolName: 'get_view_fields',
      toolArguments: { viewId: view.id },
    });
    expect(fields).toMatchObject({ viewFields: expect.any(Array) });
  });

  it('restores a related-records view only when it is scoped to the current record', async () => {
    const updateDisplay = (displaySettings: Record<string, unknown>) =>
      executeToolThroughMcp({
        toolName: 'update_page_layout_widget',
        toolArguments: { widgetId: relatedRecordsWidgetId, ...displaySettings },
      });
    const readWidget = () =>
      runPageLayoutTool<GetPageLayoutWidgetResult>({
        toolName: 'get_page_layout_widget',
        toolArguments: { widgetId: relatedRecordsWidgetId },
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
          toolArguments: { widgetId: cardWidgetId, ...settings },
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
          widgetId,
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
          toolArguments: { widgetId, title: NAME_PREFIX + ' renamed table' },
        }),
      ).toMatchObject({
        configuration: { viewId, recordLimit: 15, isUIEditable: false },
      });
      expect(
        await runPageLayoutTool({
          toolName: 'get_page_layout_widget',
          toolArguments: { widgetId },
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

  it('reads a card widget without an embedded table view', async () => {
    expect(
      await runPageLayoutTool({
        toolName: 'get_page_layout_widget',
        toolArguments: { widgetId: cardWidgetId },
      }),
    ).toMatchObject({ widget: { layout: 'CARD' }, view: null });
  });

  it('leaves no backing view when the widget update fails', async () => {
    const objectMetadataId = await findObjectMetadataIdByName('opportunity');
    const readViewIds = async () =>
      (
        await findViews({
          objectMetadataId,
          gqlFields: 'id',
          expectToFail: false,
        })
      ).data.getViews
        .map((view) => view.id)
        .sort();
    const before = await readViewIds();

    expect(
      await executeToolThroughMcp({
        toolName: 'update_page_layout_widget',
        toolArguments: {
          widgetId: cardWidgetId,
          fieldDisplayMode: FieldDisplayMode.TABLE,
          type: WidgetType.RECORD_TABLE,
        },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('configuration type'),
    });
    expect(await readViewIds()).toEqual(before);
  });

  it('creates a scoped view once and preserves its current-record filter through filter edits', async () => {
    const switchToTable = () =>
      runPageLayoutTool<{ configuration: { viewId: string } }>({
        toolName: 'update_page_layout_widget',
        toolArguments: {
          widgetId: cardWidgetId,
          fieldDisplayMode: FieldDisplayMode.TABLE,
          isUIEditable: false,
        },
      });
    const { configuration } = await switchToTable();
    createdViewId = configuration.viewId;
    expect((await switchToTable()).configuration.viewId).toBe(createdViewId);

    const objectMetadataId = await findObjectMetadataIdByName('opportunity');
    const companyFieldId = await findFieldMetadataIdByName({
      objectMetadataId,
      fieldName: 'company',
    });
    const nameFieldId = await findFieldMetadataIdByName({
      objectMetadataId,
      fieldName: 'name',
    });
    const { viewFields } = await runPageLayoutTool<{
      viewFields: {
        fieldMetadataId: string;
        isVisible: boolean;
        position: number;
      }[];
    }>({
      toolName: 'get_view_fields',
      toolArguments: { viewId: createdViewId },
    });
    expect(viewFields).toContainEqual(
      expect.objectContaining({
        fieldMetadataId: nameFieldId,
        isVisible: true,
        position: 0,
      }),
    );
    const readFilters = async () =>
      (
        await runPageLayoutTool<{
          viewFilters: {
            id: string;
            fieldMetadataId: string;
            operand: ViewFilterOperand;
            value: string;
          }[];
        }>({
          toolName: 'get_view_filters',
          toolArguments: { viewId: createdViewId },
        })
      ).viewFilters;
    const [scope] = await readFilters();
    expect(scope).toMatchObject({
      fieldMetadataId: companyFieldId,
      operand: ViewFilterOperand.IS,
    });
    expect(JSON.parse(scope.value)).toEqual({
      selectedRecordIds: [],
      isCurrentRecordSelected: true,
    });

    await runPageLayoutTool({
      toolName: 'upsert_complete_view',
      toolArguments: {
        id: createdViewId,
        filters: [
          {
            fieldMetadataId: scope.fieldMetadataId,
            operand: scope.operand,
            value: scope.value,
          },
          {
            fieldName: 'name',
            operand: ViewFilterOperand.CONTAINS,
            value: 'Renewal',
          },
        ],
      },
    });
    const updatedFilters = await readFilters();
    expect(updatedFilters).toHaveLength(2);
    expect(updatedFilters).toEqual(
      expect.arrayContaining([
        scope,
        expect.objectContaining({
          fieldMetadataId: nameFieldId,
          value: 'Renewal',
        }),
      ]),
    );
    const pointOfContact = await findFieldMetadataIdByName({
      objectMetadataId,
      fieldName: 'pointOfContact',
    });
    const ordinary = await runPageLayoutTool<{ id: string }>({
      toolName: 'create_view_filter',
      toolArguments: {
        viewId: createdViewId,
        fieldMetadataId: pointOfContact,
        operand: ViewFilterOperand.IS,
        value: scope.value,
      },
    });
    await runPageLayoutTool({
      toolName: 'update_view_filter',
      toolArguments: { id: ordinary.id, operand: ViewFilterOperand.IS_NOT },
    });
    await runPageLayoutTool({
      toolName: 'delete_view_filter',
      toolArguments: { id: ordinary.id },
    });
    await runPageLayoutTool({
      toolName: 'upsert_complete_view',
      toolArguments: {
        id: createdViewId,
        filters: [
          {
            fieldMetadataId: scope.fieldMetadataId,
            operand: ViewFilterOperand.IS_NOT,
            value: scope.value,
          },
          {
            fieldMetadataId: pointOfContact,
            operand: ViewFilterOperand.IS,
            value: scope.value,
          },
        ],
      },
    });
    expect(await readFilters()).toHaveLength(3);
    await runPageLayoutTool({
      toolName: 'upsert_complete_view',
      toolArguments: { id: createdViewId, filters: [] },
    });
    for (const [toolName, args] of [
      [
        'update_view_filter',
        { id: scope.id, operand: ViewFilterOperand.IS_NOT },
      ],
      ['delete_view_filter', { id: scope.id }],
    ] as const) {
      expect(
        await executeToolThroughMcp({ toolName, toolArguments: args }),
      ).toMatchObject({ success: false });
    }
    expect(await readFilters()).toEqual([scope]);
  });

  it('creates a new scoped view after Edit Layout changes the relation', async () => {
    const company = await findObjectMetadataIdByName('company');
    const people = await findFieldMetadataIdByName({
      objectMetadataId: company,
      fieldName: 'people',
    });
    const opportunities = await findFieldMetadataIdByName({
      objectMetadataId: company,
      fieldName: 'opportunities',
    });
    const widgetId = await createFieldWidget({
      title: NAME_PREFIX + ' changing relation',
      row: 3,
      fieldMetadataId: people,
      fieldDisplayMode: FieldDisplayMode.CARD,
    });
    const views = new Set<string>();
    try {
      for (const [fieldMetadataId, target] of [
        [people, 'person'],
        [opportunities, 'opportunity'],
        [people, 'person'],
      ] as const) {
        await updateOnePageLayoutWidget({
          expectToFail: false,
          input: {
            id: widgetId,
            configuration: {
              configurationType: WidgetConfigurationType.FIELD,
              fieldDisplayMode: FieldDisplayMode.CARD,
              fieldMetadataId,
            },
          },
        });
        const { configuration } = await runPageLayoutTool<{
          configuration: { viewId: string };
        }>({
          toolName: 'update_page_layout_widget',
          toolArguments: { widgetId, fieldDisplayMode: FieldDisplayMode.TABLE },
        });
        views.add(configuration.viewId);
        const objectMetadataId = await findObjectMetadataIdByName(target);
        const { data } = await findViewFilters({
          viewId: configuration.viewId,
          expectToFail: false,
          gqlFields: 'fieldMetadataId',
        });
        expect(data.getViewFilters).toEqual([
          {
            fieldMetadataId: await findFieldMetadataIdByName({
              objectMetadataId,
              fieldName: 'company',
            }),
          },
        ]);
      }
    } finally {
      await destroyOnePageLayoutWidget({
        expectToFail: false,
        input: { id: widgetId },
      });
      for (const viewId of views) {
        await destroyOneView({ expectToFail: false, viewId });
      }
    }
  });

  it.each([
    {
      source: 'people',
      nested: 'pointOfContactForOpportunities',
      target: 'opportunity',
      filterField: 'pointOfContact',
      throughObject: 'person',
      throughField: 'company',
    },
    {
      source: 'noteTargets',
      nested: null,
      target: 'note',
      filterField: 'noteTargets',
      throughObject: 'noteTarget',
      throughField: 'target',
    },
  ])(
    'creates a view on $target through $source',
    async ({
      source,
      nested,
      target,
      filterField,
      throughObject,
      throughField,
    }) => {
      const fieldId = async ({
        object,
        fieldName,
      }: {
        object: string;
        fieldName: string;
      }) =>
        findFieldMetadataIdByName({
          objectMetadataId: await findObjectMetadataIdByName(object),
          fieldName,
        });
      const widgetId = await createFieldWidget({
        title: NAME_PREFIX + ' ' + source,
        row: 3,
        fieldMetadataId: await fieldId({
          object: 'company',
          fieldName: source,
        }),
        nestedRelationFieldMetadataId: nested
          ? await fieldId({ object: 'person', fieldName: nested })
          : undefined,
        fieldDisplayMode: FieldDisplayMode.TABLE,
      });
      let newViewId: string | undefined;
      try {
        const { configuration } = await runPageLayoutTool<{
          configuration: { viewId: string };
        }>({
          toolName: 'update_page_layout_widget',
          toolArguments: { widgetId, fieldDisplayMode: FieldDisplayMode.TABLE },
        });
        newViewId = configuration.viewId;
        const { viewFilters } = await runPageLayoutTool<{
          viewFilters: {
            id: string;
            fieldMetadataId: string;
            operand: ViewFilterOperand;
            value: string;
            relationTargetFieldMetadataId: string;
          }[];
        }>({
          toolName: 'get_view_filters',
          toolArguments: { viewId: newViewId },
        });
        const [scope] = viewFilters;
        await runPageLayoutTool({
          toolName: 'upsert_complete_view',
          toolArguments: {
            id: newViewId,
            filters: [
              {
                fieldMetadataId: scope.fieldMetadataId,
                relationTargetFieldMetadataId:
                  scope.relationTargetFieldMetadataId,
                operand: scope.operand,
                value: scope.value,
              },
            ],
          },
        });
        const { data } = await findViewFilters({
          viewId: newViewId,
          expectToFail: false,
          gqlFields: 'id fieldMetadataId relationTargetFieldMetadataId',
        });
        expect(data.getViewFilters).toEqual([
          {
            id: scope.id,
            fieldMetadataId: await fieldId({
              object: target,
              fieldName: filterField,
            }),
            relationTargetFieldMetadataId: await fieldId({
              object: throughObject,
              fieldName: throughField,
            }),
          },
        ]);
      } finally {
        await destroyOnePageLayoutWidget({
          expectToFail: false,
          input: { id: widgetId },
        });
        if (isDefined(newViewId)) {
          await destroyOneView({ expectToFail: false, viewId: newViewId });
        }
      }
    },
  );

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
          toolArguments: { widgetId: cardWidgetId },
        }),
      ).toMatchObject({
        success: false,
        error: 'PAGE_LAYOUT_WIDGET_NOT_FOUND',
      });
      expect(
        await executeToolThroughMcp({
          toolName: 'update_page_layout_widget',
          toolArguments: {
            widgetId: cardWidgetId,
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

  it('does not return an inactive widget by ID', async () => {
    expect(
      await executeToolThroughMcp({
        toolName: 'get_page_layout_widget',
        toolArguments: { widgetId: inactiveWidgetId },
      }),
    ).toMatchObject({ success: false });
  });
});
