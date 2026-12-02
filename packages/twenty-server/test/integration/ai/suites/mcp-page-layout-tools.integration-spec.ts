import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { createOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/create-one-page-layout-tab.util';
import { destroyOnePageLayoutTab } from 'test/integration/metadata/suites/page-layout-tab/utils/destroy-one-page-layout-tab.util';
import { createOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/create-one-page-layout-widget.util';
import { destroyOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/destroy-one-page-layout-widget.util';
import { updateOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/update-one-page-layout-widget.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { createOneView } from 'test/integration/metadata/suites/view/utils/create-one-view.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import {
  PageLayoutTabLayoutMode,
  PageLayoutType,
  ViewFilterOperand,
  ViewSortDirection,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';

import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { createOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/create-one-view-filter.util';
import { findOneView } from 'test/integration/metadata/suites/view/utils/find-one-view.util';
import { type PageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-widget-tool-output.util';

const NAME_PREFIX = 'MCP page layout tools';
const CURRENT_RECORD_FILTER_VALUE =
  '{"isCurrentRecordSelected":true,"selectedRecordIds":[]}';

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

const getWidget = (widgetId: string) =>
  runPageLayoutTool<PageLayoutWidgetToolOutput>({
    toolName: 'get_page_layout_widget',
    toolArguments: { widgetId },
  });

const updateWidgetView = (toolArguments: Record<string, unknown>) =>
  runPageLayoutTool<PageLayoutWidgetToolOutput>({
    toolName: 'update_page_layout_widget_view',
    toolArguments,
  });

const expectWidgetViewUpdateToFail = async ({
  toolArguments,
  errorSubstring,
}: {
  toolArguments: Record<string, unknown>;
  errorSubstring: string;
}) => {
  expect(
    await executeToolThroughMcp({
      toolName: 'update_page_layout_widget_view',
      toolArguments,
    }),
  ).toMatchObject({
    success: false,
    message: 'Failed to execute update_page_layout_widget_view',
    error: expect.stringContaining(errorSubstring),
  });
};

const updateWidget = (toolArguments: Record<string, unknown>) =>
  runPageLayoutTool<object>({
    toolName: 'update_page_layout_widget',
    toolArguments,
  });

const toFieldVisibility = ({
  fieldName,
  isVisible,
}: Pick<
  NonNullable<PageLayoutWidgetToolOutput['view']>['fields'][number],
  'fieldName' | 'isVisible'
>) => ({
  fieldName,
  isVisible,
});

describe('MCP page layout tools (integration)', () => {
  let pageLayoutId: string;
  let pageLayoutTabId: string;
  let viewId: string;
  let plainKanbanViewId: string;
  let relatedRecordsWidgetId: string;
  let cardWidgetId: string;
  let plainKanbanWidgetId: string;
  let accountOwnerWidgetId: string;
  let inactiveWidgetId: string;
  let stageFieldMetadataId: string;

  beforeAll(async () => {
    const companyObjectMetadataId = await findObjectMetadataIdByName('company');
    const opportunityObjectMetadataId =
      await findObjectMetadataIdByName('opportunity');
    const opportunitiesFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: companyObjectMetadataId,
      fieldName: 'opportunities',
    });
    const accountOwnerFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: companyObjectMetadataId,
      fieldName: 'accountOwner',
    });
    stageFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: opportunityObjectMetadataId,
      fieldName: 'stage',
    });
    const companyFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: opportunityObjectMetadataId,
      fieldName: 'company',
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

    await createOneViewFilter({
      expectToFail: false,
      input: {
        viewId,
        fieldMetadataId: companyFieldMetadataId,
        operand: ViewFilterOperand.IS,
        value: CURRENT_RECORD_FILTER_VALUE,
      },
    });

    const { data: plainKanbanViewData } = await createOneView({
      expectToFail: false,
      input: {
        name: `${NAME_PREFIX} opportunities pipeline`,
        objectMetadataId: opportunityObjectMetadataId,
        icon: 'IconLayoutKanban',
        type: ViewType.KANBAN,
        mainGroupByFieldMetadataId: stageFieldMetadataId,
      },
    });

    plainKanbanViewId = plainKanbanViewData.createView.id;

    const createFieldWidget = async ({
      title,
      row,
      fieldMetadataId,
      fieldDisplayMode,
      widgetViewId,
    }: {
      title: string;
      row: number;
      fieldMetadataId: string;
      fieldDisplayMode: FieldDisplayMode;
      widgetViewId?: string;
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
            viewId: widgetViewId,
          },
        },
      });

      return data.createPageLayoutWidget.id;
    };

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
    plainKanbanWidgetId = await createFieldWidget({
      title: `${NAME_PREFIX} opportunities pipeline`,
      row: 2,
      fieldMetadataId: opportunitiesFieldMetadataId,
      fieldDisplayMode: FieldDisplayMode.TABLE,
      widgetViewId: plainKanbanViewId,
    });
    accountOwnerWidgetId = await createFieldWidget({
      title: `${NAME_PREFIX} account owner card`,
      row: 3,
      fieldMetadataId: accountOwnerFieldMetadataId,
      fieldDisplayMode: FieldDisplayMode.CARD,
    });
    inactiveWidgetId = await createFieldWidget({
      title: `${NAME_PREFIX} inactive cards`,
      row: 4,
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
      plainKanbanWidgetId,
      accountOwnerWidgetId,
      inactiveWidgetId,
    ]) {
      await destroyOnePageLayoutWidget({
        expectToFail: false,
        input: { id: widgetId },
      });
    }
    for (const createdViewId of [viewId, plainKanbanViewId]) {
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

  it('should read the embedded view without listing its record scope filter', async () => {
    const result = await getWidget(relatedRecordsWidgetId);
    expect(result.widget.configuration).not.toHaveProperty('viewId');
    expect(result).toMatchObject({
      widget: {
        id: relatedRecordsWidgetId,
        pageObjectName: 'company',
        layout: 'KANBAN',
        fieldName: 'opportunities',
      },
      view: {
        objectName: 'opportunity',
        layout: 'KANBAN',
        mainGroupByFieldName: 'stage',
        isScopedToCurrentRecord: true,
        filters: [],
      },
      viewUnavailableReason: null,
    });
  });

  it('should show the widget on mobile only, then to everyone', async () => {
    expect(
      await updateWidget({
        widgetId: relatedRecordsWidgetId,
        visibility: { device: 'MOBILE' },
      }),
    ).toBeDefined();

    expect(await getWidget(relatedRecordsWidgetId)).toMatchObject({
      widget: {
        visibility: { mode: 'CONDITIONS', device: 'MOBILE', roles: [] },
      },
    });

    await updateWidget({ widgetId: relatedRecordsWidgetId, visibility: null });

    expect(await getWidget(relatedRecordsWidgetId)).toMatchObject({
      widget: { visibility: { mode: 'EVERYONE' } },
    });
  });

  it('should show the widget as cards, then restore its embedded view', async () => {
    await updateWidget({
      widgetId: relatedRecordsWidgetId,
      fieldDisplayMode: FieldDisplayMode.CARD,
    });

    expect(await getWidget(relatedRecordsWidgetId)).toMatchObject({
      widget: { layout: 'CARD' },
      view: null,
    });

    await updateWidget({
      widgetId: relatedRecordsWidgetId,
      fieldDisplayMode: FieldDisplayMode.TABLE,
    });

    expect(await getWidget(relatedRecordsWidgetId)).toMatchObject({
      widget: { layout: 'KANBAN' },
      view: { layout: 'KANBAN', isScopedToCurrentRecord: true },
    });
  });

  it('should hide one field when view.fields is sent back with isVisible toggled', async () => {
    await updateWidgetView({
      widgetId: relatedRecordsWidgetId,
      fields: [
        { fieldName: 'name' },
        { fieldName: 'amount' },
        { fieldName: 'closeDate', isVisible: false },
        { fieldName: 'stage' },
      ],
    });

    const { view } = await getWidget(relatedRecordsWidgetId);

    jestExpectToBeDefined(view);
    expect(view.fields.map(toFieldVisibility)).toEqual([
      { fieldName: 'name', isVisible: true },
      { fieldName: 'amount', isVisible: true },
      { fieldName: 'closeDate', isVisible: false },
      { fieldName: 'stage', isVisible: true },
    ]);

    await updateWidgetView({
      widgetId: relatedRecordsWidgetId,
      fields: view.fields.map((field) =>
        field.fieldName === 'amount' ? { ...field, isVisible: false } : field,
      ),
    });

    const { view: updatedView } = await getWidget(relatedRecordsWidgetId);

    jestExpectToBeDefined(updatedView);
    expect(updatedView.fields.map(toFieldVisibility)).toEqual([
      { fieldName: 'name', isVisible: true },
      { fieldName: 'amount', isVisible: false },
      { fieldName: 'closeDate', isVisible: false },
      { fieldName: 'stage', isVisible: true },
    ]);
  });

  it('should keep sorts in the order sent and require clearing them before a reorder', async () => {
    const closeDateDescending = {
      fieldName: 'closeDate',
      direction: ViewSortDirection.DESC,
    };
    const nameAscending = {
      fieldName: 'name',
      direction: ViewSortDirection.ASC,
    };

    await updateWidgetView({ widgetId: relatedRecordsWidgetId, sorts: [] });
    await updateWidgetView({
      widgetId: relatedRecordsWidgetId,
      sorts: [closeDateDescending, nameAscending],
    });

    expect(await getWidget(relatedRecordsWidgetId)).toMatchObject({
      view: { sorts: [closeDateDescending, nameAscending] },
    });

    await expectWidgetViewUpdateToFail({
      toolArguments: {
        widgetId: relatedRecordsWidgetId,
        sorts: [nameAscending, closeDateDescending],
      },
      errorSubstring: 'send sorts [] first',
    });

    expect(await getWidget(relatedRecordsWidgetId)).toMatchObject({
      view: { sorts: [closeDateDescending, nameAscending] },
    });

    await updateWidgetView({ widgetId: relatedRecordsWidgetId, sorts: [] });
    await updateWidgetView({
      widgetId: relatedRecordsWidgetId,
      sorts: [nameAscending, closeDateDescending],
    });

    expect(await getWidget(relatedRecordsWidgetId)).toMatchObject({
      view: { sorts: [nameAscending, closeDateDescending] },
    });
  });

  it('applies fields, filters and sorts together and preserves the record scope', async () => {
    const { view } = await updateWidgetView({
      widgetId: relatedRecordsWidgetId,
      fields: [{ fieldName: 'name' }, { fieldName: 'stage' }],
      filters: [{ fieldName: 'name', operand: 'CONTAINS', value: 'sample' }],
      sorts: [{ fieldName: 'name', direction: 'ASC' }],
    });
    expect(view).toMatchObject({
      isScopedToCurrentRecord: true,
      filters: [
        expect.objectContaining({ fieldName: 'name', value: 'sample' }),
      ],
      sorts: [expect.objectContaining({ fieldName: 'name', direction: 'ASC' })],
    });
    expect(
      view?.fields
        .filter(({ isVisible }) => isVisible)
        .map(({ fieldName }) => fieldName),
    ).toEqual(['name', 'stage']);
  });

  it('should switch the embedded view to LIST and keep its group-by and record scope', async () => {
    await updateWidgetView({
      widgetId: relatedRecordsWidgetId,
      layout: 'LIST',
    });

    expect(await getWidget(relatedRecordsWidgetId)).toMatchObject({
      widget: { layout: 'LIST' },
      view: {
        layout: 'LIST',
        mainGroupByFieldName: 'stage',
        isScopedToCurrentRecord: true,
      },
    });
  });

  it('should report no change when the embedded view already has the requested layout', async () => {
    expect(
      await executeToolThroughMcp({
        toolName: 'update_page_layout_widget_view',
        toolArguments: { widgetId: relatedRecordsWidgetId, layout: 'LIST' },
      }),
    ).toMatchObject({
      success: true,
      message: expect.stringContaining('No changes'),
      result: { widget: { layout: 'LIST' } },
    });
  });

  it('should refuse to change the view of a widget that has no embedded view', async () => {
    await expectWidgetViewUpdateToFail({
      toolArguments: { widgetId: cardWidgetId, layout: 'TABLE' },
      errorSubstring: 'CARD mode',
    });
  });

  it('should refuse upsert_complete_view on a widget view and name the widget', async () => {
    expect(
      await executeToolThroughMcp({
        toolName: 'upsert_complete_view',
        toolArguments: { id: viewId, name: `${NAME_PREFIX} renamed` },
      }),
    ).toMatchObject({
      success: false,
      message: 'Failed to execute upsert_complete_view',
      error: expect.stringContaining(relatedRecordsWidgetId),
    });
  });

  it('should replace the user filters and keep the record scope', async () => {
    expect(
      await updateWidgetView({
        widgetId: relatedRecordsWidgetId,
        filters: [{ fieldName: 'name', operand: 'CONTAINS', value: 'acme' }],
      }),
    ).toMatchObject({
      view: {
        isScopedToCurrentRecord: true,
        filters: [{ fieldName: 'name', operand: 'CONTAINS', value: 'acme' }],
      },
    });

    await updateWidgetView({ widgetId: relatedRecordsWidgetId, filters: [] });

    expect(await getWidget(relatedRecordsWidgetId)).toMatchObject({
      view: { isScopedToCurrentRecord: true, filters: [] },
    });
  });

  it('should refuse to edit a regular KANBAN view shown by a widget and leave it unchanged', async () => {
    expect(await getWidget(plainKanbanWidgetId)).toMatchObject({
      widget: { id: plainKanbanWidgetId, layout: 'KANBAN' },
      view: null,
      viewUnavailableReason: expect.stringContaining('regular view'),
    });

    await expectWidgetViewUpdateToFail({
      toolArguments: {
        widgetId: plainKanbanWidgetId,
        layout: 'TABLE',
        mainGroupByFieldName: null,
      },
      errorSubstring: 'regular view',
    });

    const { data } = await findOneView({
      viewId: plainKanbanViewId,
      expectToFail: false,
    });

    expect(data.getView).toMatchObject({
      id: plainKanbanViewId,
      type: ViewType.KANBAN,
      mainGroupByFieldMetadataId: stageFieldMetadataId,
    });
  });

  it('should give no view reason for a field that can only be shown inline and refuse to edit its view', async () => {
    expect(await getWidget(accountOwnerWidgetId)).toMatchObject({
      widget: { layout: 'CARD', fieldName: 'accountOwner' },
      view: null,
      viewUnavailableReason: null,
    });

    await expectWidgetViewUpdateToFail({
      toolArguments: { widgetId: accountOwnerWidgetId, layout: 'TABLE' },
      errorSubstring: 'no embedded view',
    });
  });

  it('should accept view.filters sent back unchanged with their null keys next to a new filter', async () => {
    await updateWidgetView({
      widgetId: relatedRecordsWidgetId,
      filters: [{ fieldName: 'name', operand: 'CONTAINS', value: 'acme' }],
    });

    const { view } = await getWidget(relatedRecordsWidgetId);

    jestExpectToBeDefined(view);
    expect(view.filters).toEqual([
      expect.objectContaining({
        fieldName: 'name',
        operand: 'CONTAINS',
        value: 'acme',
        subFieldName: null,
        relationTargetFieldName: null,
        filterGroupId: null,
      }),
    ]);

    await updateWidgetView({
      widgetId: relatedRecordsWidgetId,
      filters: [...view.filters, { fieldName: 'amount', operand: 'IS_EMPTY' }],
    });

    const { view: updatedView } = await getWidget(relatedRecordsWidgetId);

    jestExpectToBeDefined(updatedView);
    expect(updatedView.isScopedToCurrentRecord).toBe(true);
    expect(updatedView.filters).toHaveLength(2);
    expect(updatedView.filters).toEqual(
      expect.arrayContaining([
        ...view.filters,
        expect.objectContaining({
          fieldName: 'amount',
          operand: 'IS_EMPTY',
          value: '',
        }),
      ]),
    );

    await updateWidgetView({ widgetId: relatedRecordsWidgetId, filters: [] });
  });
  it('refuses to read an inactive widget by id', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'get_page_layout_widget',
      toolArguments: { widgetId: inactiveWidgetId },
    });
    expect(output).toMatchObject({
      success: false,
      error: expect.stringContaining('inactive'),
    });
  });
});
