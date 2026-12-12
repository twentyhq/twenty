import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { getMcpToolCatalog } from 'test/integration/graphql/suites/application-role-intersection/utils/get-mcp-tool-catalog.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { ToolCategory } from 'twenty-shared/ai';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

const VIEW_READ_TOOL_NAMES = [
  'list_views',
  'get_view',
  'get_view_query_parameters',
  'list_view_fields',
  'list_view_filters',
  'list_view_sorts',
];

const VIEW_WRITE_TOOL_NAMES = [
  'upsert_complete_view',
  'create_view',
  'update_view',
  'delete_view',
  'create_view_fields',
  'update_view_fields',
  'delete_view_field',
  'create_view_filters',
  'update_view_filter',
  'delete_view_filter',
  'create_view_sorts',
  'update_view_sort',
  'delete_view_sort',
];

const VIEW_NAME_PREFIX = 'MCP view tools';
const MISSING_VIEW_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

type ViewSummary = { id: string; name: string };
type ViewFieldSummary = {
  id: string;
  fieldMetadataId: string;
  fieldName: string | null;
};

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
}): Promise<ViewSummary[]> => {
  const result = await runViewTool<{ views: ViewSummary[] }>({
    toolName: 'list_views',
    toolArguments: { objectName, limit: 100 },
    token,
  });

  jestExpectToBeDefined(result);

  return result.views;
};

const listViewIds = async (objectName: string) =>
  (await listViews({ objectName })).map(({ id }) => id);

const listViewFields = async (viewId: string): Promise<ViewFieldSummary[]> => {
  const result = await runViewTool<{ viewFields: ViewFieldSummary[] }>({
    toolName: 'list_view_fields',
    toolArguments: { viewId },
  });

  jestExpectToBeDefined(result);

  return result.viewFields;
};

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
      toolArguments: {
        toolNames: [...VIEW_READ_TOOL_NAMES, ...VIEW_WRITE_TOOL_NAMES],
      },
      token: API_KEY_ACCESS_TOKEN,
    });

    expect(result.isError).toBe(false);

    const payload = JSON.parse(result.content[0].text);

    expect(payload.notFound).toEqual([]);
    expect(payload.tools).toMatchSnapshot();
  });

  it('should build, edit and delete a view', async () => {
    const viewName = `${VIEW_NAME_PREFIX} companies`;

    const createdView = await runViewTool<ViewSummary>({
      toolName: 'create_view',
      toolArguments: {
        name: viewName,
        objectName: 'company',
        fieldNames: ['name', 'domainName'],
      },
    });

    expect(createdView).toMatchObject({
      name: viewName,
      objectName: 'company',
      type: 'TABLE',
      isPrivate: false,
    });

    const viewId = createdView?.id;

    jestExpectToBeDefined(viewId);

    expect(await listViewIds('company')).toContain(viewId);

    const viewFields = await listViewFields(viewId);

    expect(viewFields.map(({ fieldName }) => fieldName).sort()).toEqual([
      'domainName',
      'name',
    ]);

    const nameViewField = viewFields.find(
      ({ fieldName }) => fieldName === 'name',
    );
    const domainNameViewField = viewFields.find(
      ({ fieldName }) => fieldName === 'domainName',
    );

    jestExpectToBeDefined(nameViewField);
    jestExpectToBeDefined(domainNameViewField);

    expect(
      await runViewTool({
        toolName: 'update_view_fields',
        toolArguments: {
          viewFields: [
            { id: domainNameViewField.id, size: 220, isVisible: false },
          ],
        },
      }),
    ).toEqual({
      viewFields: [
        expect.objectContaining({
          id: domainNameViewField.id,
          isVisible: false,
        }),
      ],
    });
    expect(
      (await listViewFields(viewId)).find(
        ({ id }) => id === domainNameViewField.id,
      ),
    ).toMatchObject({ size: 220, isVisible: false });

    expect(
      await runViewTool({
        toolName: 'delete_view_field',
        toolArguments: { id: domainNameViewField.id },
      }),
    ).toEqual({ id: domainNameViewField.id, deleted: true });

    expect(
      await runViewTool({
        toolName: 'create_view_fields',
        toolArguments: {
          viewFields: [
            {
              viewId,
              fieldMetadataId: domainNameViewField.fieldMetadataId,
              position: 1,
            },
          ],
        },
      }),
    ).toEqual({
      viewFields: [
        {
          id: expect.any(String),
          viewId,
          fieldMetadataId: domainNameViewField.fieldMetadataId,
          position: 1,
          isVisible: true,
        },
      ],
    });

    const createdFilters = await runViewTool<{
      viewFilters: { id: string }[];
    }>({
      toolName: 'create_view_filters',
      toolArguments: {
        viewFilters: [
          {
            viewId,
            fieldMetadataId: nameViewField.fieldMetadataId,
            operand: 'CONTAINS',
            value: 'acme',
          },
        ],
      },
    });

    const filter = createdFilters?.viewFilters[0];

    jestExpectToBeDefined(filter);
    expect(filter).toMatchObject({
      viewId,
      fieldMetadataId: nameViewField.fieldMetadataId,
      operand: 'CONTAINS',
    });

    expect(
      await runViewTool({
        toolName: 'update_view_filter',
        toolArguments: { id: filter.id, value: 'globex' },
      }),
    ).toMatchObject({ id: filter.id, value: 'globex' });

    expect(
      await runViewTool({
        toolName: 'create_view_filters',
        toolArguments: {
          viewFilters: [
            {
              viewId,
              fieldMetadataId: nameViewField.fieldMetadataId,
              operand: 'DOES_NOT_CONTAIN',
              value: 'test',
            },
          ],
        },
      }),
    ).toMatchObject({
      viewFilters: [{ viewId, operand: 'DOES_NOT_CONTAIN' }],
    });

    expect(
      (
        await runViewTool<{ viewFilters: { id: string }[] }>({
          toolName: 'list_view_filters',
          toolArguments: { viewId },
        })
      )?.viewFilters.map(({ id }) => id),
    ).toContain(filter.id);

    expect(
      await runViewTool({
        toolName: 'delete_view_filter',
        toolArguments: { id: filter.id },
      }),
    ).toEqual({ id: filter.id, deleted: true });

    const sort = (
      await runViewTool<{ viewSorts: { id: string }[] }>({
        toolName: 'create_view_sorts',
        toolArguments: {
          viewSorts: [
            { viewId, fieldMetadataId: nameViewField.fieldMetadataId },
          ],
        },
      })
    )?.viewSorts[0];

    jestExpectToBeDefined(sort);
    expect(sort).toMatchObject({
      viewId,
      fieldMetadataId: nameViewField.fieldMetadataId,
      direction: 'ASC',
    });

    expect(
      await runViewTool({
        toolName: 'update_view_sort',
        toolArguments: { id: sort.id, direction: 'DESC' },
      }),
    ).toMatchObject({ id: sort.id, direction: 'DESC' });

    expect(
      (
        await runViewTool<{ viewSorts: { id: string }[] }>({
          toolName: 'list_view_sorts',
          toolArguments: { viewId },
        })
      )?.viewSorts.map(({ id }) => id),
    ).toEqual([sort.id]);

    expect(
      await runViewTool({
        toolName: 'delete_view_sort',
        toolArguments: { id: sort.id },
      }),
    ).toEqual({ id: sort.id, deleted: true });

    expect(
      await runViewTool({
        toolName: 'create_view_sorts',
        toolArguments: {
          viewSorts: [
            {
              viewId,
              fieldMetadataId: nameViewField.fieldMetadataId,
              direction: 'DESC',
            },
          ],
        },
      }),
    ).toMatchObject({ viewSorts: [{ viewId, direction: 'DESC' }] });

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
        toolName: 'upsert_complete_view',
        toolArguments: { id: viewId, name: renamedViewName, sorts: [] },
      }),
    ).toMatchObject({
      id: viewId,
      name: renamedViewName,
      fieldCount: 2,
      filterCount: 1,
      sortCount: 0,
    });

    expect(
      await runViewTool({
        toolName: 'update_view',
        toolArguments: { id: viewId, icon: 'IconStar' },
      }),
    ).toMatchObject({ id: viewId, name: renamedViewName, icon: 'IconStar' });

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
      toolName: 'create_view',
      toolArguments: {
        name: viewName,
        objectName: 'opportunity',
        type: 'KANBAN',
        mainGroupByFieldName: 'stage',
      },
    });

    jestExpectToBeDefined(kanbanView);
    expect(kanbanView).toMatchObject({ name: viewName, type: 'KANBAN' });

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: kanbanView.id },
    });
  });

  it('should keep columns and groups in place when a view read with get_view is sent back', async () => {
    const createdView = await runViewTool<ViewSummary>({
      toolName: 'upsert_complete_view',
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

    const view = await runViewTool<Record<string, unknown>>({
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

    const filterGroups = view.filterGroups as {
      id: string;
      logicalOperator: string;
      parentFilterGroupId?: string;
    }[];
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

    const viewFieldIdsBefore = (await listViewFields(viewId)).map(
      ({ id }) => id,
    );
    await runViewTool({
      toolName: 'upsert_complete_view',
      toolArguments: { ...view, name: 'Renamed' },
    });

    expect(
      await runViewTool({
        toolName: 'get_view',
        toolArguments: { id: viewId },
      }),
    ).toEqual({ ...view, name: 'Renamed' });
    expect((await listViewFields(viewId)).map(({ id }) => id).sort()).toEqual(
      viewFieldIdsBefore.sort(),
    );

    await runViewTool({
      toolName: 'upsert_complete_view',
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
      toolName: 'upsert_complete_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} pipeline columns`,
        objectName: 'opportunity',
        fields: [{ fieldName: 'name' }, { fieldName: 'amount' }],
      },
    });

    const viewId = createdView?.id;

    jestExpectToBeDefined(viewId);

    await runViewTool({
      toolName: 'upsert_complete_view',
      toolArguments: {
        id: viewId,
        type: 'KANBAN',
        mainGroupByFieldName: 'stage',
        viewGroups: [
          { fieldValue: 'PROPOSAL' },
          { fieldValue: 'NEW' },
          { fieldValue: 'MEETING', isVisible: false },
        ],
      },
    });

    const view = await runViewTool<{
      type: string;
      mainGroupByFieldName: string;
      viewGroups: { fieldValue: string; isVisible: boolean }[];
    }>({ toolName: 'get_view', toolArguments: { id: viewId } });

    expect(view).toMatchObject({
      type: 'KANBAN',
      mainGroupByFieldName: 'stage',
    });
    expect(view?.viewGroups.slice(0, 3)).toEqual([
      { fieldValue: 'PROPOSAL', isVisible: true },
      { fieldValue: 'NEW', isVisible: true },
      { fieldValue: 'MEETING', isVisible: false },
    ]);
    expect(view?.viewGroups.slice(3).every(({ isVisible }) => !isVisible)).toBe(
      true,
    );

    expect(
      await runFailingViewTool({
        toolName: 'upsert_complete_view',
        toolArguments: { id: viewId, viewGroups: [{ fieldValue: 'LOST' }] },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('View group "LOST" does not exist'),
    });

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: viewId },
    });
  });

  it.each([
    {
      title: 'a kanban grouped by a relation field',
      toolName: 'create_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} pipeline by company`,
        objectName: 'opportunity',
        type: 'KANBAN',
        mainGroupByFieldName: 'company',
      },
      error:
        'Field "company" has type "RELATION" and cannot be used as a group-by field. Only SELECT fields are supported for grouping (board columns and table groups).',
    },
    {
      title: 'a table grouped by a text field',
      toolName: 'create_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} companies by name`,
        objectName: 'company',
        type: 'TABLE',
        mainGroupByFieldName: 'name',
      },
      error:
        'Field "name" has type "TEXT" and cannot be used as a group-by field. Only SELECT fields are supported for grouping (board columns and table groups).',
    },
    {
      title: 'a table upserted with a text group-by field',
      toolName: 'upsert_complete_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} upserted companies by name`,
        objectName: 'company',
        type: 'TABLE',
        mainGroupByFieldName: 'name',
      },
      error:
        'Field "name" has type "TEXT" and cannot be used as a group-by field. Only SELECT fields are supported for grouping (board columns and table groups).',
    },
    {
      title: 'a calendar on a field that is not a date',
      toolName: 'create_view',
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
      toolName: 'create_view',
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
      toolName: 'upsert_complete_view',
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
      toolName: 'upsert_complete_view',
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
      toolName: 'upsert_complete_view',
      toolArguments: {
        id: view.id,
        filters: [currentRecordFilter, notEmptyFilter],
      },
    });

    expect(await readFilters()).toHaveLength(2);
  });

  it('should refuse to reorder existing sorts, which keep their priority', async () => {
    const view = await runViewTool<{ id: string }>({
      toolName: 'upsert_complete_view',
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

    expect(
      await runFailingViewTool({
        toolName: 'upsert_complete_view',
        toolArguments: {
          id: view.id,
          sorts: [
            { fieldName: 'employees', direction: 'DESC' },
            { fieldName: 'name', direction: 'ASC' },
          ],
        },
      }),
    ).toMatchObject({
      success: false,
      error: expect.stringContaining('Existing sorts keep their priority'),
    });

    await runViewTool({
      toolName: 'upsert_complete_view',
      toolArguments: {
        id: view.id,
        sorts: [
          { fieldName: 'name', direction: 'DESC' },
          { fieldName: 'createdAt', direction: 'ASC' },
        ],
      },
    });

    const updatedView = await runViewTool<{ sorts: Record<string, unknown>[] }>(
      {
        toolName: 'get_view',
        toolArguments: { id: view.id },
      },
    );

    expect(updatedView?.sorts).toEqual([
      { fieldName: 'name', direction: 'DESC' },
      { fieldName: 'createdAt', direction: 'ASC' },
    ]);
  });

  it('should refuse two filter groups without a parent', async () => {
    expect(
      await runFailingViewTool({
        toolName: 'upsert_complete_view',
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
        toolName: 'create_view',
        toolArguments: {
          name: viewName,
          objectName: 'company',
          fieldNames: ['name', 'unknownField'],
        },
      }),
    ).toEqual({
      success: false,
      message: 'Failed to execute create_view',
      error:
        'Field "unknownField" not found on this object. Use list_fields to list available fields.',
    });
    expect(
      (await listViews({ objectName: 'company' })).map(({ name }) => name),
    ).not.toContain(viewName);
  });

  it('should take fields by name in the view field, filter and sort tools', async () => {
    const createdView = await runViewTool<ViewSummary>({
      toolName: 'create_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} opportunities by field name`,
        objectName: 'opportunity',
        fieldNames: ['name'],
      },
    });
    const viewId = createdView?.id;

    jestExpectToBeDefined(viewId);

    expect(
      await runViewTool({
        toolName: 'create_view_fields',
        toolArguments: {
          viewFields: [{ viewId, fieldName: 'amount', position: 1 }],
        },
      }),
    ).toMatchObject({ viewFields: [{ viewId }] });
    expect(
      (await listViewFields(viewId)).map(({ fieldName }) => fieldName).sort(),
    ).toEqual(['amount', 'name']);

    expect(
      await runViewTool({
        toolName: 'create_view_filters',
        toolArguments: {
          viewFilters: [
            { viewId, fieldName: 'name', operand: 'CONTAINS', value: 'acme' },
          ],
        },
      }),
    ).toMatchObject({ viewFilters: [{ viewId, operand: 'CONTAINS' }] });
    expect(
      await runViewTool({
        toolName: 'create_view_sorts',
        toolArguments: {
          viewSorts: [{ viewId, fieldName: 'closeDate', direction: 'DESC' }],
        },
      }),
    ).toMatchObject({ viewSorts: [{ viewId, direction: 'DESC' }] });

    expect(
      await runFailingViewTool({
        toolName: 'create_view_sorts',
        toolArguments: {
          viewSorts: [
            { viewId, fieldName: 'name', direction: 'ASC' },
            { viewId, fieldName: 'unknownField' },
          ],
        },
      }),
    ).toMatchObject({
      success: false,
      message: 'Created 1 of 2 view sort(s); view sort 2 failed.',
      error: expect.stringContaining('"unknownField"'),
      result: { viewSorts: [{ viewId, direction: 'ASC' }] },
    });

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: viewId },
    });
  });

  it('should accept the old single-item and many-item view tool names with their old arguments', async () => {
    const createdView = await runViewTool<ViewSummary>({
      toolName: 'create_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} opportunities through old tool names`,
        objectName: 'opportunity',
        fieldNames: ['name'],
      },
    });
    const viewId = createdView?.id;

    jestExpectToBeDefined(viewId);

    expect(
      await runViewTool({
        toolName: 'create_view_field',
        toolArguments: { viewId, fieldName: 'amount', position: 1 },
      }),
    ).toMatchObject({ viewFields: [{ viewId }] });
    expect(
      await runViewTool({
        toolName: 'create_many_view_filters',
        toolArguments: {
          filters: [
            { viewId, fieldName: 'name', operand: 'CONTAINS', value: 'acme' },
          ],
        },
      }),
    ).toMatchObject({ viewFilters: [{ viewId, operand: 'CONTAINS' }] });
    expect(
      await runViewTool({
        toolName: 'create_view_sort',
        toolArguments: { viewId, fieldName: 'closeDate', direction: 'DESC' },
      }),
    ).toMatchObject({ viewSorts: [{ viewId, direction: 'DESC' }] });

    await runViewTool({
      toolName: 'delete_view',
      toolArguments: { id: viewId },
    });
  });

  it.each([
    { toolName: 'update_view', toolArguments: { name: 'Renamed' } },
    { toolName: 'upsert_complete_view', toolArguments: { name: 'Renamed' } },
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
        error: `View with id ${MISSING_VIEW_ID} not found`,
      });
    },
  );

  it('should only let the creator change an unlisted view', async () => {
    const unlistedView = await runViewTool<ViewSummary>({
      toolName: 'create_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} private companies`,
        objectName: 'company',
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

    const toolCalls = [
      {
        toolName: 'update_view',
        toolArguments: {
          id: unlistedView.id,
          name: `${VIEW_NAME_PREFIX} renamed private companies`,
        },
      },
      {
        toolName: 'upsert_complete_view',
        toolArguments: {
          id: unlistedView.id,
          name: `${VIEW_NAME_PREFIX} renamed private companies`,
        },
      },
      {
        toolName: 'delete_view',
        toolArguments: { id: unlistedView.id },
      },
    ];

    for (const token of [
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
      APPLE_PHIL_GUEST_ACCESS_TOKEN,
    ]) {
      for (const { toolName, toolArguments } of toolCalls) {
        expect(
          await runFailingViewTool({ toolName, toolArguments, token }),
        ).toEqual({
          success: false,
          message: `Failed to execute ${toolName}`,
          error: `View with id ${unlistedView.id} not found`,
        });
      }
    }

    expect(
      await runViewTool({
        toolName: 'update_view',
        toolArguments: {
          id: unlistedView.id,
          name: `${VIEW_NAME_PREFIX} renamed private companies`,
        },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      }),
    ).toMatchObject({
      id: unlistedView.id,
      name: `${VIEW_NAME_PREFIX} renamed private companies`,
    });

    expect(
      await runViewTool({
        toolName: 'delete_view',
        toolArguments: { id: unlistedView.id },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      }),
    ).toMatchObject({ id: unlistedView.id, deleted: true });
  });

  it('should only list the fields, filters and sorts of an unlisted view to its creator', async () => {
    const unlistedView = await runViewTool<ViewSummary>({
      toolName: 'create_view',
      toolArguments: {
        name: `${VIEW_NAME_PREFIX} private children`,
        objectName: 'company',
        fieldNames: ['name', 'domainName'],
        isPrivate: true,
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    jestExpectToBeDefined(unlistedView);

    const listChildIds = async (token: string) => {
      const [fields, filters, sorts] = await Promise.all([
        runViewTool<{ viewFields: ViewFieldSummary[] }>({
          toolName: 'list_view_fields',
          toolArguments: { viewId: unlistedView.id },
          token,
        }),
        runViewTool<{ viewFilters: { id: string }[] }>({
          toolName: 'list_view_filters',
          toolArguments: { viewId: unlistedView.id },
          token,
        }),
        runViewTool<{ viewSorts: { id: string }[] }>({
          toolName: 'list_view_sorts',
          toolArguments: { viewId: unlistedView.id },
          token,
        }),
      ]);

      return {
        viewFieldIds: fields?.viewFields.map(({ id }) => id),
        viewFilterIds: filters?.viewFilters.map(({ id }) => id),
        viewSortIds: sorts?.viewSorts.map(({ id }) => id),
      };
    };

    const creatorViewFields = (
      await runViewTool<{ viewFields: ViewFieldSummary[] }>({
        toolName: 'list_view_fields',
        toolArguments: { viewId: unlistedView.id },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      })
    )?.viewFields;

    jestExpectToBeDefined(creatorViewFields);

    const nameViewField = creatorViewFields.find(
      ({ fieldName }) => fieldName === 'name',
    );

    jestExpectToBeDefined(nameViewField);

    const filter = (
      await runViewTool<{ viewFilters: { id: string }[] }>({
        toolName: 'create_view_filters',
        toolArguments: {
          viewFilters: [
            {
              viewId: unlistedView.id,
              fieldMetadataId: nameViewField.fieldMetadataId,
              operand: 'CONTAINS',
              value: 'acme',
            },
          ],
        },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      })
    )?.viewFilters[0];
    const sort = (
      await runViewTool<{ viewSorts: { id: string }[] }>({
        toolName: 'create_view_sorts',
        toolArguments: {
          viewSorts: [
            {
              viewId: unlistedView.id,
              fieldMetadataId: nameViewField.fieldMetadataId,
            },
          ],
        },
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      })
    )?.viewSorts[0];

    jestExpectToBeDefined(filter);
    jestExpectToBeDefined(sort);

    expect(await listChildIds(APPLE_JANE_ADMIN_ACCESS_TOKEN)).toEqual({
      viewFieldIds: creatorViewFields.map(({ id }) => id),
      viewFilterIds: [filter.id],
      viewSortIds: [sort.id],
    });

    for (const token of [
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
      APPLE_PHIL_GUEST_ACCESS_TOKEN,
      API_KEY_ACCESS_TOKEN,
    ]) {
      expect(await listChildIds(token)).toEqual({
        viewFieldIds: [],
        viewFilterIds: [],
        viewSortIds: [],
      });
    }
  });

  // The seeded guest role cannot access tools, so it lacks VIEWS
  describe('for a guest without VIEWS', () => {
    const findWorkspaceViewId = async () => {
      const result = await runViewTool<{
        views: (ViewSummary & { isPrivate: boolean })[];
      }>({
        toolName: 'list_views',
        toolArguments: { objectName: 'company', limit: 100 },
        token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      });

      const workspaceView = result?.views.find(({ isPrivate }) => !isPrivate);

      jestExpectToBeDefined(workspaceView);

      return workspaceView.id;
    };

    it('should list every tool of the view category', async () => {
      const catalog = await getMcpToolCatalog({
        token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
      });

      expect(catalog[ToolCategory.VIEW].map(({ name }) => name).sort()).toEqual(
        [...VIEW_READ_TOOL_NAMES, ...VIEW_WRITE_TOOL_NAMES].sort(),
      );
    });

    it('should run a read tool', async () => {
      expect(
        await listViews({
          objectName: 'company',
          token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
        }),
      ).not.toHaveLength(0);
    });

    it('should refuse to create a workspace view', async () => {
      expect(
        await runFailingViewTool({
          toolName: 'create_view',
          toolArguments: {
            name: `${VIEW_NAME_PREFIX} guest companies`,
            objectName: 'company',
          },
          token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
        }),
      ).toEqual({
        success: false,
        message: 'Failed to execute create_view',
        error: 'You do not have permission to create workspace-level views',
      });
    });

    it('should refuse to change a workspace view or its sorts', async () => {
      const workspaceViewId = await findWorkspaceViewId();

      for (const { toolName, toolArguments } of [
        {
          toolName: 'update_view',
          toolArguments: { id: workspaceViewId, name: 'Renamed' },
        },
        {
          toolName: 'delete_view',
          toolArguments: { id: workspaceViewId },
        },
        {
          toolName: 'create_view_sorts',
          toolArguments: {
            viewSorts: [
              {
                viewId: workspaceViewId,
                fieldMetadataId: (await listViewFields(workspaceViewId))[0]
                  .fieldMetadataId,
              },
            ],
          },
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
        toolName: 'create_view',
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
          toolName: 'update_view',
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
