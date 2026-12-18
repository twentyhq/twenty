import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { getMcpToolCatalog } from 'test/integration/graphql/suites/application-role-intersection/utils/get-mcp-tool-catalog.util';
import { findViewFields } from 'test/integration/metadata/suites/view-field/utils/find-view-fields.util';
import { findViewSorts } from 'test/integration/metadata/suites/view-sort/utils/find-view-sorts.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { ToolCategory } from 'twenty-shared/ai';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type ViewToolOutputService } from 'src/engine/metadata-modules/view/tools/services/view-tool-output.service';

const VIEW_TOOL_NAMES = [
  'delete_view',
  'get_view',
  'get_view_query_parameters',
  'list_views',
  'save_view',
];

const VIEW_NAME_PREFIX = 'MCP view tools';
const MISSING_VIEW_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

type ViewSummary = { id: string; name: string };
type SavedView = Awaited<ReturnType<ViewToolOutputService['toSaveViewShape']>>;

const callViewTool = ({
  toolName,
  toolArguments,
  token = API_KEY_ACCESS_TOKEN,
}: {
  toolName: string;
  toolArguments: Record<string, unknown>;
  token?: string;
}) =>
  callMcpTool({
    toolName: 'execute_tool',
    toolArguments: { toolName, arguments: toolArguments },
    token,
  });

const runViewTool = async <TResult>(
  call: Parameters<typeof callViewTool>[0],
): Promise<TResult | undefined> => {
  const result = await callViewTool(call);

  expect(result.isError).toBe(false);

  const output: ToolOutput<TResult> = JSON.parse(result.content[0].text);

  expect(output.success).toBe(true);

  return output.result;
};

const runFailingViewTool = async (
  call: Parameters<typeof callViewTool>[0],
): Promise<ToolOutput> => {
  const result = await callViewTool(call);

  expect(result.isError).toBe(true);

  return JSON.parse(result.content[0].text);
};

const listViews = async ({
  objectName,
  token,
}: {
  objectName: string;
  token?: string;
}): Promise<(ViewSummary & { isPrivate: boolean })[]> => {
  const result = await runViewTool<{
    views: (ViewSummary & { isPrivate: boolean })[];
  }>({
    toolName: 'list_views',
    toolArguments: { objectName, limit: 100 },
    token,
  });

  jestExpectToBeDefined(result);

  return result.views;
};

const listViewIds = async (objectName: string) =>
  (await listViews({ objectName })).map(({ id }) => id);

const getView = async (id: string) => {
  const view = await runViewTool<SavedView>({
    toolName: 'get_view',
    toolArguments: { id },
  });

  jestExpectToBeDefined(view);

  return view;
};

// Ids are not part of the tool output, so in-place checks read them over GraphQL
const listViewFieldIds = async (viewId: string) =>
  (await findViewFields({ viewId, gqlFields: 'id' })).data.getViewFields
    .map(({ id }) => id)
    .sort();

const listViewSortIds = async (viewId: string) =>
  (await findViewSorts({ viewId, gqlFields: 'id' })).data.getViewSorts
    .map(({ id }) => id)
    .sort();

describe('MCP view tools (integration)', () => {
  // Unlisted views are only listed to their creator, so the admin cleans up its own
  afterAll(async () => {
    for (const token of [
      API_KEY_ACCESS_TOKEN,
      APPLE_JANE_ADMIN_ACCESS_TOKEN,
      APPLE_PHIL_GUEST_ACCESS_TOKEN,
    ]) {
      for (const objectName of ['company', 'opportunity']) {
        const leakedViews = (await listViews({ objectName, token })).filter(
          ({ name }) => name.startsWith(VIEW_NAME_PREFIX),
        );

        for (const { id } of leakedViews) {
          await callViewTool({
            toolName: 'delete_view',
            toolArguments: { id },
            token,
          });
        }
      }
    }
  });

  it('should describe the view tools to the model', async () => {
    const result = await callMcpTool({
      toolName: 'learn_tools',
      toolArguments: { toolNames: VIEW_TOOL_NAMES },
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(result.isError).toBe(false);

    const payload = JSON.parse(result.content[0].text);

    expect(payload.notFound).toEqual([]);
    expect(payload.tools).toMatchSnapshot();
  });

  it('should list views with their object and key', async () => {
    const views = await runViewTool<{
      views: { objectName: string; key: string | null }[];
    }>({
      toolName: 'list_views',
      toolArguments: { objectName: 'company', limit: 100 },
    });

    expect(views?.views).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ objectName: 'company', key: 'INDEX' }),
      ]),
    );
  });

  it('should build, edit and delete a view', async () => {
    const viewName = `${VIEW_NAME_PREFIX} companies`;

    const createdView = await runViewTool<SavedView>({
      toolName: 'save_view',
      toolArguments: {
        name: viewName,
        objectName: 'company',
        fields: [{ fieldName: 'name' }, { fieldName: 'domainName' }],
      },
    });

    expect(createdView).toMatchObject({
      name: viewName,
      objectName: 'company',
      type: 'TABLE',
      isPrivate: false,
      fields: [
        { fieldName: 'name', isVisible: true },
        { fieldName: 'domainName', isVisible: true },
      ],
      filterGroups: [],
      filters: [],
      sorts: [],
    });

    const viewId = createdView?.id;

    jestExpectToBeDefined(viewId);

    expect(await listViewIds('company')).toContain(viewId);

    const viewFieldIds = await listViewFieldIds(viewId);

    expect(
      await runViewTool({
        toolName: 'save_view',
        toolArguments: {
          id: viewId,
          fields: [
            { fieldName: 'name' },
            { fieldName: 'domainName', size: 220, isVisible: false },
          ],
          filters: [{ fieldName: 'name', operand: 'CONTAINS', value: 'acme' }],
          sorts: [{ fieldName: 'name', direction: 'DESC' }],
        },
      }),
    ).toMatchObject({
      fields: [
        { fieldName: 'name', isVisible: true },
        { fieldName: 'domainName', size: 220, isVisible: false },
      ],
      filters: [{ fieldName: 'name', operand: 'CONTAINS', value: 'acme' }],
      sorts: [{ fieldName: 'name', direction: 'DESC' }],
    });
    expect(await listViewFieldIds(viewId)).toEqual(viewFieldIds);

    expect(
      await runViewTool({
        toolName: 'get_view_query_parameters',
        toolArguments: { viewId },
      }),
    ).toMatchObject({
      orderBy: [{ name: 'DescNullsLast' }, { position: 'AscNullsFirst' }],
    });

    const renamedViewName = `${VIEW_NAME_PREFIX} renamed companies`;

    expect(
      await runViewTool({
        toolName: 'save_view',
        toolArguments: {
          id: viewId,
          name: renamedViewName,
          icon: 'IconStar',
          fields: [{ fieldName: 'name' }],
          sorts: [],
        },
      }),
    ).toMatchObject({
      id: viewId,
      name: renamedViewName,
      icon: 'IconStar',
      fields: [{ fieldName: 'name' }],
      filters: [{ fieldName: 'name', operand: 'CONTAINS' }],
      sorts: [],
    });

    expect(
      await runViewTool({
        toolName: 'delete_view',
        toolArguments: { id: viewId },
      }),
    ).toEqual({ id: viewId, name: renamedViewName, deleted: true });
    expect(await listViewIds('company')).not.toContain(viewId);
  });

  it('should create a kanban view grouped by a select field', async () => {
    const viewName = `${VIEW_NAME_PREFIX} pipeline`;

    const kanbanView = await runViewTool<ViewSummary>({
      toolName: 'save_view',
      toolArguments: {
        name: viewName,
        objectName: 'opportunity',
        type: 'KANBAN',
        mainGroupByFieldName: 'stage',
      },
    });

    jestExpectToBeDefined(kanbanView);
    expect(kanbanView).toMatchObject({
      name: viewName,
      type: 'KANBAN',
      mainGroupByFieldName: 'stage',
    });

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: kanbanView.id },
    });
  });

  it('should rename a kanban view grouped by a many-to-one relation from its get_view result', async () => {
    const kanbanView = await runViewTool<SavedView>({
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} by company`,
        objectName: 'opportunity',
        type: 'KANBAN',
        mainGroupByFieldName: 'company',
      },
    });

    jestExpectToBeDefined(kanbanView);

    const currentView = await runViewTool<SavedView>({
      toolName: 'get_view',
      toolArguments: { id: kanbanView.id },
    });

    const renamedView = await runViewTool<SavedView>({
      toolName: 'save_view',
      toolArguments: {
        ...currentView,
        name: `${VIEW_NAME_PREFIX} deals by company`,
      },
    });

    expect(renamedView).toMatchObject({
      name: `${VIEW_NAME_PREFIX} deals by company`,
      type: 'KANBAN',
      mainGroupByFieldName: 'company',
    });

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: kanbanView.id },
    });
  });

  it('should keep columns and groups in place when a view read with get_view is sent back', async () => {
    const createdView = await runViewTool<ViewSummary>({
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} round trip`,
        objectName: 'company',
        fields: [
          { fieldName: 'name' },
          { fieldName: 'employees', aggregateOperation: 'SUM', label: 'Staff' },
        ],
        filterGroups: [
          { id: 'root', logicalOperator: 'AND' },
          { id: 'or-1', logicalOperator: 'OR', parentFilterGroupId: 'root' },
        ],
        filters: [
          {
            fieldName: 'name',
            operand: 'CONTAINS',
            value: 'tech',
            filterGroupId: 'root',
          },
          {
            fieldName: 'employees',
            operand: 'GREATER_THAN_OR_EQUAL',
            value: 100,
            filterGroupId: 'or-1',
          },
          {
            fieldName: 'employees',
            operand: 'LESS_THAN_OR_EQUAL',
            value: 5,
            filterGroupId: 'or-1',
          },
        ],
        sorts: [{ fieldName: 'employees', direction: 'DESC' }],
      },
    });

    const viewId = createdView?.id;

    jestExpectToBeDefined(viewId);

    const view = await runViewTool<SavedView>({
      toolName: 'get_view',
      toolArguments: { id: viewId },
    });

    jestExpectToBeDefined(view);
    expect(view).toMatchObject({
      id: viewId,
      objectName: 'company',
      type: 'TABLE',
      fields: [
        { fieldName: 'name', isVisible: true },
        {
          fieldName: 'employees',
          isVisible: true,
          aggregateOperation: 'SUM',
          label: 'Staff',
        },
      ],
      sorts: [{ fieldName: 'employees', direction: 'DESC' }],
    });

    const { filterGroups } = view;
    const rootFilterGroup = filterGroups.find(
      ({ logicalOperator }) => logicalOperator === 'AND',
    );
    const orFilterGroup = filterGroups.find(
      ({ logicalOperator }) => logicalOperator === 'OR',
    );

    jestExpectToBeDefined(rootFilterGroup);
    expect(orFilterGroup).toEqual({
      id: expect.any(String),
      logicalOperator: 'OR',
      parentFilterGroupId: rootFilterGroup.id,
    });
    expect(view.filters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          fieldName: 'name',
          filterGroupId: rootFilterGroup.id,
        }),
        expect.objectContaining({
          operand: 'GREATER_THAN_OR_EQUAL',
          filterGroupId: orFilterGroup?.id,
        }),
      ]),
    );

    const viewFieldIdsBefore = await listViewFieldIds(viewId);
    await runViewTool({
      toolName: 'save_view',
      toolArguments: { ...view, name: 'Renamed' },
    });

    expect(
      await runViewTool({
        toolName: 'get_view',
        toolArguments: { id: viewId },
      }),
    ).toEqual({ ...view, name: 'Renamed' });
    expect(await listViewFieldIds(viewId)).toEqual(viewFieldIdsBefore);

    await runViewTool({
      toolName: 'save_view',
      toolArguments: {
        id: viewId,
        name: `${VIEW_NAME_PREFIX} round trip`,
        filters: [{ fieldName: 'name', operand: 'CONTAINS', value: 'acme' }],
      },
    });

    expect(
      await runViewTool({
        toolName: 'get_view',
        toolArguments: { id: viewId },
      }),
    ).toMatchObject({
      filterGroups: [],
      filters: [{ fieldName: 'name', operand: 'CONTAINS', value: 'acme' }],
      fields: view.fields,
    });

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: viewId },
    });
  });

  it('should order and hide kanban columns, and turn a table into a kanban', async () => {
    const createdView = await runViewTool<ViewSummary>({
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} pipeline columns`,
        objectName: 'opportunity',
        fields: [{ fieldName: 'name' }, { fieldName: 'amount' }],
      },
    });

    const viewId = createdView?.id;

    jestExpectToBeDefined(viewId);

    await runViewTool({
      toolName: 'save_view',
      toolArguments: {
        id: viewId,
        type: 'KANBAN',
        mainGroupByFieldName: 'stage',
        groups: [
          { fieldValue: 'PROPOSAL' },
          { fieldValue: 'NEW' },
          { fieldValue: 'MEETING', isVisible: false },
        ],
      },
    });

    const view = await runViewTool<{
      type: string;
      mainGroupByFieldName: string;
      groups: { fieldValue: string; isVisible: boolean }[];
    }>({ toolName: 'get_view', toolArguments: { id: viewId } });

    expect(view).toMatchObject({
      type: 'KANBAN',
      mainGroupByFieldName: 'stage',
      shouldHideEmptyGroups: false,
    });
    expect(view?.groups.slice(0, 3)).toEqual([
      { fieldValue: 'PROPOSAL', isVisible: true },
      { fieldValue: 'NEW', isVisible: true },
      { fieldValue: 'MEETING', isVisible: false },
    ]);
    expect(view?.groups.slice(3).every(({ isVisible }) => !isVisible)).toBe(
      true,
    );

    expect(
      await runFailingViewTool({
        toolName: 'save_view',
        toolArguments: { id: viewId, groups: [{ fieldValue: 'LOST' }] },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('View group "LOST" does not exist'),
    });

    await runViewTool({
      toolName: 'save_view',
      toolArguments: { id: viewId, shouldHideEmptyGroups: true },
    });

    expect(
      await runViewTool({
        toolName: 'get_view',
        toolArguments: { id: viewId },
      }),
    ).toMatchObject({ shouldHideEmptyGroups: true, groups: view?.groups });

    expect(
      await runFailingViewTool({
        toolName: 'save_view',
        toolArguments: { id: viewId, mainGroupByFieldName: null },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('KANBAN'),
    });

    expect(
      await runFailingViewTool({
        toolName: 'save_view',
        toolArguments: { id: viewId, groupBy: 'stage' },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('groupBy'),
    });

    await runViewTool({
      toolName: 'save_view',
      toolArguments: { id: viewId, type: 'TABLE', mainGroupByFieldName: null },
    });

    const tableView = await runViewTool<SavedView>({
      toolName: 'get_view',
      toolArguments: { id: viewId },
    });

    expect(tableView).toMatchObject({ type: 'TABLE' });
    expect(tableView).not.toHaveProperty('mainGroupByFieldName');
    expect(tableView).not.toHaveProperty('groups');

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: viewId },
    });
  });

  it.each([
    {
      title: 'a kanban grouped by a one-to-many relation',
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} companies by people`,
        objectName: 'company',
        type: 'KANBAN',
        mainGroupByFieldName: 'people',
      },
      error:
        'Field "people" (RELATION) cannot group a view: use a SELECT field or a many-to-one relation (e.g. "company").',
    },
    {
      title: 'a table grouped by a text field',
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} companies by name`,
        objectName: 'company',
        type: 'TABLE',
        mainGroupByFieldName: 'name',
      },
      error:
        'Field "name" (TEXT) cannot group a view: use a SELECT field or a many-to-one relation (e.g. "company").',
    },
    {
      title: 'a calendar on a field that is not a date',
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} calendar`,
        objectName: 'company',
        type: 'CALENDAR',
        calendarLayout: 'MONTH',
        calendarFieldName: 'name',
      },
      error:
        'Field "name" has type "TEXT" and cannot be used as a calendar field. Only DATE or DATE_TIME fields are supported.',
    },
    {
      title: 'a table with a calendar field that is not a date',
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} companies with a calendar field`,
        objectName: 'company',
        type: 'TABLE',
        calendarFieldName: 'name',
      },
      error:
        'Field "name" has type "TEXT" and cannot be used as a calendar field. Only DATE or DATE_TIME fields are supported.',
    },
  ])('should refuse $title', async ({ toolName, toolArguments, error }) => {
    expect(await runFailingViewTool({ toolName, toolArguments })).toEqual({
      success: false,
      message: `Failed to execute ${toolName}`,
      error,
    });
  });

  it("should keep a widget view's current-record filter when a filter on the same field is added", async () => {
    const currentRecordFilter = {
      fieldName: 'company',
      operand: 'IS',
      value: { isCurrentRecordSelected: true, selectedRecordIds: [] },
    };
    const notEmptyFilter = {
      fieldName: 'company',
      operand: 'IS_NOT_EMPTY',
      value: '',
    };
    const view = await runViewTool<{ id: string }>({
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} widget scope`,
        objectName: 'opportunity',
        type: 'TABLE_WIDGET',
        filters: [currentRecordFilter],
      },
    });

    jestExpectToBeDefined(view);

    const readFilters = async () =>
      (
        await runViewTool<{ filters: Record<string, unknown>[] }>({
          toolName: 'get_view',
          toolArguments: { id: view.id },
        })
      )?.filters;

    await runViewTool({
      toolName: 'save_view',
      toolArguments: { id: view.id, filters: [notEmptyFilter] },
    });

    expect(await readFilters()).toEqual(
      expect.arrayContaining([
        expect.objectContaining(currentRecordFilter),
        expect.objectContaining({
          fieldName: 'company',
          operand: 'IS_NOT_EMPTY',
        }),
      ]),
    );

    await runViewTool({
      toolName: 'save_view',
      toolArguments: {
        id: view.id,
        filters: [currentRecordFilter, notEmptyFilter],
      },
    });

    expect(await readFilters()).toHaveLength(2);
  });

  it('should reorder sorts, recreating those whose priority changes', async () => {
    const view = await runViewTool<{ id: string }>({
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} sort priority`,
        objectName: 'company',
        sorts: [
          { fieldName: 'name', direction: 'ASC' },
          { fieldName: 'employees', direction: 'DESC' },
        ],
      },
    });

    jestExpectToBeDefined(view);
    expect((await getView(view.id)).sorts).toEqual([
      { fieldName: 'name', direction: 'ASC' },
      { fieldName: 'employees', direction: 'DESC' },
    ]);

    const sortIdsBefore = await listViewSortIds(view.id);

    await runViewTool({
      toolName: 'save_view',
      toolArguments: {
        id: view.id,
        sorts: [
          { fieldName: 'employees', direction: 'DESC' },
          { fieldName: 'name', direction: 'ASC' },
        ],
      },
    });

    expect((await getView(view.id)).sorts).toEqual([
      { fieldName: 'employees', direction: 'DESC' },
      { fieldName: 'name', direction: 'ASC' },
    ]);
    expect(
      (
        await runViewTool<{ orderBy: Record<string, string>[] }>({
          toolName: 'get_view_query_parameters',
          toolArguments: { viewId: view.id },
        })
      )?.orderBy.slice(0, 2),
    ).toEqual([{ employees: 'DescNullsLast' }, { name: 'AscNullsLast' }]);

    const sortIdsAfterReorder = await listViewSortIds(view.id);

    expect(
      sortIdsAfterReorder.filter((id) => sortIdsBefore.includes(id)),
    ).toHaveLength(1);

    await runViewTool({
      toolName: 'save_view',
      toolArguments: {
        id: view.id,
        sorts: [
          { fieldName: 'employees', direction: 'ASC' },
          { fieldName: 'name', direction: 'ASC' },
          { fieldName: 'createdAt', direction: 'ASC' },
        ],
      },
    });

    expect((await getView(view.id)).sorts).toEqual([
      { fieldName: 'employees', direction: 'ASC' },
      { fieldName: 'name', direction: 'ASC' },
      { fieldName: 'createdAt', direction: 'ASC' },
    ]);
    expect(
      (await listViewSortIds(view.id)).filter((id) =>
        sortIdsAfterReorder.includes(id),
      ),
    ).toHaveLength(2);

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: view.id },
    });
  });

  it('should save an extra column showing a field of the related records', async () => {
    const view = await runViewTool<SavedView>({
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} people titles`,
        objectName: 'company',
        fields: [
          { fieldName: 'name' },
          { fieldName: 'people' },
          {
            fieldName: 'people',
            isCanonical: false,
            relationTargetFieldName: 'jobTitle',
            label: 'Titles',
            relationScope: {
              filters: [
                { fieldName: 'jobTitle', operand: 'IS_NOT_EMPTY', value: '' },
              ],
              sorts: [{ fieldName: 'createdAt', direction: 'DESC' }],
              limit: 3,
            },
          },
        ],
      },
    });

    jestExpectToBeDefined(view);

    const extraColumn = {
      fieldName: 'people',
      isCanonical: false,
      relationTargetFieldName: 'jobTitle',
      label: 'Titles',
      relationScope: {
        filters: [
          { fieldName: 'jobTitle', operand: 'IS_NOT_EMPTY', value: '' },
        ],
        filterGroups: [],
        sorts: [{ fieldName: 'createdAt', direction: 'DESC' }],
        limit: 3,
      },
    };

    expect(view.fields).toEqual([
      expect.objectContaining({ fieldName: 'name' }),
      expect.not.objectContaining({ isCanonical: false }),
      expect.objectContaining(extraColumn),
    ]);

    const fetchedView = await getView(view.id);
    const viewFieldIds = await listViewFieldIds(view.id);

    expect(fetchedView).toEqual(view);

    await runViewTool({
      toolName: 'save_view',
      toolArguments: { ...fetchedView, name: `${VIEW_NAME_PREFIX} titles` },
    });

    expect(await getView(view.id)).toEqual({
      ...fetchedView,
      name: `${VIEW_NAME_PREFIX} titles`,
    });
    expect(await listViewFieldIds(view.id)).toEqual(viewFieldIds);

    await runViewTool({
      toolName: 'save_view',
      toolArguments: {
        id: view.id,
        fields: [{ fieldName: 'name' }, { fieldName: 'people' }],
      },
    });

    expect((await getView(view.id)).fields).toHaveLength(2);

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: view.id },
    });
  });

  it('should refuse two filter groups without a parent', async () => {
    expect(
      await runFailingViewTool({
        toolName: 'save_view',
        toolArguments: {
          name: `${VIEW_NAME_PREFIX} two root groups`,
          objectName: 'company',
          filterGroups: [
            { id: 'first', logicalOperator: 'OR' },
            { id: 'second', logicalOperator: 'OR' },
          ],
          filters: [
            {
              fieldName: 'name',
              operand: 'CONTAINS',
              value: 'a',
              filterGroupId: 'first',
            },
            {
              fieldName: 'name',
              operand: 'CONTAINS',
              value: 'b',
              filterGroupId: 'second',
            },
          ],
        },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining(
        'only one group without parentFilterGroupId',
      ),
    });
  });

  it('should create no view when a field name is unknown', async () => {
    const viewName = `${VIEW_NAME_PREFIX} companies with an unknown field`;

    expect(
      await runFailingViewTool({
        toolName: 'save_view',
        toolArguments: {
          name: viewName,
          objectName: 'company',
          fields: [{ fieldName: 'name' }, { fieldName: 'unknownField' }],
        },
      }),
    ).toEqual({
      success: false,
      message: 'Failed to execute save_view',
      error:
        'Field "unknownField" not found on this object. Use list_fields to list available fields.',
    });
    expect(
      (await listViews({ objectName: 'company' })).map(({ name }) => name),
    ).not.toContain(viewName);
  });

  it('should accept the old view tool names with their old arguments', async () => {
    const createdView = await runViewTool<ViewSummary>({
      toolName: 'create_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} opportunities through old tool names`,
        objectName: 'opportunity',
        fieldNames: ['name', 'amount'],
      },
    });
    const viewId = createdView?.id;

    jestExpectToBeDefined(viewId);

    expect(
      await runViewTool({
        toolName: 'list_view_fields',
        toolArguments: { viewId },
      }),
    ).toMatchObject({
      id: viewId,
      fields: [{ fieldName: 'name' }, { fieldName: 'amount' }],
    });

    expect(
      await runViewTool({
        toolName: 'upsert_complete_view',
        toolArguments: {
          id: viewId,
          sorts: [{ fieldName: 'closeDate', direction: 'DESC' }],
        },
      }),
    ).toMatchObject({ sorts: [{ fieldName: 'closeDate', direction: 'DESC' }] });

    expect(
      await runViewTool({
        toolName: 'update_view',
        toolArguments: { id: viewId, icon: 'IconStar' },
      }),
    ).toMatchObject({ id: viewId, icon: 'IconStar' });

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: viewId },
    });
  });

  it.each([
    ['update_view_filter', 'send the edited lists back with save_view'],
    ['update_page_layout_widget_view', "save_view with the widget's viewId"],
  ])(
    'should point the removed %s tool to its replacement',
    async (toolName, replacementHint) => {
      expect(await runFailingViewTool({ toolName, toolArguments: {} })).toEqual(
        expect.objectContaining({
          success: false,
          error: expect.stringContaining(replacementHint),
        }),
      );
    },
  );

  it.each([
    { toolName: 'get_view', toolArguments: {} },
    { toolName: 'save_view', toolArguments: { name: 'Renamed' } },
    { toolName: 'delete_view', toolArguments: {} },
  ])(
    'should refuse $toolName on a view that does not exist',
    async ({ toolName, toolArguments }) => {
      expect(
        await runFailingViewTool({
          toolName,
          toolArguments: { id: MISSING_VIEW_ID, ...toolArguments },
        }),
      ).toEqual({
        success: false,
        message: `Failed to execute ${toolName}`,
        error: expect.stringContaining(MISSING_VIEW_ID),
      });
    },
  );

  it('should only show and let the creator change an unlisted view', async () => {
    const unlistedView = await runViewTool<ViewSummary>({
      toolName: 'save_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} private companies`,
        objectName: 'company',
        fields: [{ fieldName: 'name' }],
        isPrivate: true,
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    jestExpectToBeDefined(unlistedView);
    expect(
      (
        await listViews({
          objectName: 'company',
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        })
      ).map(({ id }) => id),
    ).not.toContain(unlistedView.id);

    const renamedViewName = `${VIEW_NAME_PREFIX} renamed private companies`;
    const toolCalls = [
      { toolName: 'get_view', toolArguments: { id: unlistedView.id } },
      {
        toolName: 'save_view',
        toolArguments: { id: unlistedView.id, name: renamedViewName },
      },
      { toolName: 'delete_view', toolArguments: { id: unlistedView.id } },
    ];

    for (const token of [
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
      APPLE_PHIL_GUEST_ACCESS_TOKEN,
      API_KEY_ACCESS_TOKEN,
    ]) {
      for (const { toolName, toolArguments } of toolCalls) {
        expect(
          await runFailingViewTool({ toolName, toolArguments, token }),
        ).toEqual({
          success: false,
          message: `Failed to execute ${toolName}`,
          error: expect.stringMatching(
            new RegExp(`View .*${unlistedView.id}.* not found`),
          ),
        });
      }
    }

    expect(
      await runViewTool({
        toolName: 'save_view',
        toolArguments: { id: unlistedView.id, name: renamedViewName },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      }),
    ).toMatchObject({
      id: unlistedView.id,
      name: renamedViewName,
      isPrivate: true,
      fields: [{ fieldName: 'name' }],
    });

    expect(
      await runFailingViewTool({
        toolName: 'save_view',
        toolArguments: { id: unlistedView.id, isPrivate: false },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      }),
    ).toMatchObject({
      success: false,
      error: 'isPrivate can only be set when creating a view.',
    });

    expect(
      await runViewTool({
        toolName: 'delete_view',
        toolArguments: { id: unlistedView.id },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      }),
    ).toMatchObject({ id: unlistedView.id, deleted: true });
  });

  // The seeded guest role cannot access tools, so it lacks VIEWS
  describe('for a guest without VIEWS', () => {
    const findWorkspaceViewId = async () => {
      const workspaceView = (
        await listViews({
          objectName: 'company',
          token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
        })
      ).find(({ isPrivate }) => !isPrivate);

      jestExpectToBeDefined(workspaceView);

      return workspaceView.id;
    };

    it('should list every tool of the view category', async () => {
      const catalog = await getMcpToolCatalog({
        token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      });

      expect(catalog[ToolCategory.VIEW].map(({ name }) => name).sort()).toEqual(
        VIEW_TOOL_NAMES,
      );
    });

    it('should run the read tools', async () => {
      const workspaceViewId = await findWorkspaceViewId();

      expect(
        await runViewTool({
          toolName: 'get_view',
          toolArguments: { id: workspaceViewId },
          token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
        }),
      ).toMatchObject({ id: workspaceViewId, objectName: 'company' });
    });

    it('should refuse to create a workspace view', async () => {
      expect(
        await runFailingViewTool({
          toolName: 'save_view',
          toolArguments: {
            name: `${VIEW_NAME_PREFIX} guest companies`,
            objectName: 'company',
          },
          token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
        }),
      ).toEqual({
        success: false,
        message: 'Failed to execute save_view',
        error: 'You do not have permission to create workspace-level views',
      });
    });

    it('should refuse to change a workspace view or its sorts', async () => {
      const workspaceViewId = await findWorkspaceViewId();

      for (const { toolName, toolArguments } of [
        {
          toolName: 'save_view',
          toolArguments: { id: workspaceViewId, name: 'Renamed' },
        },
        {
          toolName: 'save_view',
          toolArguments: {
            id: workspaceViewId,
            sorts: [{ fieldName: 'name', direction: 'ASC' }],
          },
        },
        {
          toolName: 'delete_view',
          toolArguments: { id: workspaceViewId },
        },
      ]) {
        expect(
          await runFailingViewTool({
            toolName,
            toolArguments,
            token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
          }),
        ).toEqual({
          success: false,
          message: `Failed to execute ${toolName}`,
          error: 'You do not have permission to modify this view',
        });
      }
    });

    it('should edit and delete its own unlisted view', async () => {
      const unlistedView = await runViewTool<ViewSummary>({
        toolName: 'save_view',
        toolArguments: {
          name: `${VIEW_NAME_PREFIX} guest private companies`,
          objectName: 'company',
          isPrivate: true,
        },
        token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      });

      jestExpectToBeDefined(unlistedView);

      const renamedViewName = `${VIEW_NAME_PREFIX} guest renamed companies`;

      expect(
        await runViewTool({
          toolName: 'save_view',
          toolArguments: { id: unlistedView.id, name: renamedViewName },
          token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
        }),
      ).toMatchObject({ id: unlistedView.id, name: renamedViewName });

      expect(
        await runViewTool({
          toolName: 'delete_view',
          toolArguments: { id: unlistedView.id },
          token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
        }),
      ).toMatchObject({ id: unlistedView.id, deleted: true });
    });
  });
});
