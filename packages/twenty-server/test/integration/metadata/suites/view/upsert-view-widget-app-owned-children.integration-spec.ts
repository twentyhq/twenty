import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { findViewFilterGroups } from 'test/integration/metadata/suites/view-filter-group/utils/find-view-filter-groups.util';
import { findViewFilters } from 'test/integration/metadata/suites/view-filter/utils/find-view-filters.util';
import { findViewSorts } from 'test/integration/metadata/suites/view-sort/utils/find-view-sorts.util';
import { findViewChildIds } from 'test/integration/metadata/suites/view/utils/find-view-child-ids.util';
import { upsertViewWidget } from 'test/integration/metadata/suites/view/utils/upsert-view-widget.util';
import { findFieldMetadataIdByName } from 'test/integration/utils/find-field-metadata-id-by-name.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { isNonEmptyString } from '@sniptt/guards';
import { type Manifest } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  PageLayoutTabLayoutMode,
  PageLayoutType,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewSortDirection,
  ViewType,
  WidgetType,
} from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const TEST_VIEW_ID = uuidv4();
const TEST_VIEW_SORT_ID = uuidv4();
const TEST_VIEW_FILTER_ID = uuidv4();
const TEST_VIEW_FILTER_GROUP_ID = uuidv4();
const TEST_LAYOUT_ID = uuidv4();
const TEST_TAB_ID = uuidv4();
const TEST_WIDGET_ID = uuidv4();

const PERSON = STANDARD_OBJECTS.person;

const buildManifest = (): Manifest =>
  buildBaseManifest({
    appId: TEST_APP_ID,
    roleId: TEST_ROLE_ID,
    overrides: {
      views: [
        {
          universalIdentifier: TEST_VIEW_ID,
          name: 'App owned widget view',
          objectUniversalIdentifier: PERSON.universalIdentifier,
          type: ViewType.TABLE,
          icon: 'IconList',
          position: 0,
          sorts: [
            {
              universalIdentifier: TEST_VIEW_SORT_ID,
              fieldMetadataUniversalIdentifier:
                PERSON.fields.jobTitle.universalIdentifier,
              direction: ViewSortDirection.DESC,
            },
          ],
          filterGroups: [
            {
              universalIdentifier: TEST_VIEW_FILTER_GROUP_ID,
              logicalOperator: ViewFilterGroupLogicalOperator.AND,
            },
          ],
          filters: [
            {
              universalIdentifier: TEST_VIEW_FILTER_ID,
              fieldMetadataUniversalIdentifier:
                PERSON.fields.jobTitle.universalIdentifier,
              operand: ViewFilterOperand.CONTAINS,
              value: 'engineer',
              viewFilterGroupUniversalIdentifier: TEST_VIEW_FILTER_GROUP_ID,
              positionInViewFilterGroup: 0,
            },
          ],
        },
      ],
      pageLayouts: [
        {
          universalIdentifier: TEST_LAYOUT_ID,
          name: 'App owned widget dashboard',
          type: PageLayoutType.DASHBOARD,
          tabs: [
            {
              universalIdentifier: TEST_TAB_ID,
              title: 'Tables',
              position: 0,
              layoutMode: PageLayoutTabLayoutMode.GRID,
              widgets: [
                {
                  universalIdentifier: TEST_WIDGET_ID,
                  title: 'App owned table',
                  type: WidgetType.RECORD_TABLE,
                  objectUniversalIdentifier: PERSON.universalIdentifier,
                  position: {
                    layoutMode: PageLayoutTabLayoutMode.GRID,
                    row: 0,
                    column: 0,
                    rowSpan: 4,
                    columnSpan: 6,
                  },
                  configuration: {
                    configurationType: 'RECORD_TABLE',
                    viewUniversalIdentifier: TEST_VIEW_ID,
                  },
                },
              ],
            },
          ],
        },
      ],
    },
  });

const findIdByUniversalIdentifierOrThrow = async ({
  table,
  universalIdentifier,
}: {
  table: string;
  universalIdentifier: string;
}): Promise<string> => {
  const [row] = await globalThis.testDataSource.query(
    `SELECT id FROM core."${table}" WHERE "universalIdentifier" = $1`,
    [universalIdentifier],
  );

  if (!isNonEmptyString(row?.id)) {
    throw new Error(`No ${table} found for ${universalIdentifier}`);
  }

  return row.id;
};

const countViewChildren = async (viewId: string) => {
  const [viewSortIds, viewFilterIds, viewFilterGroupIds] = await Promise.all(
    ['getViewSorts', 'getViewFilters', 'getViewFilterGroups'].map(
      (listQueryName) => findViewChildIds({ listQueryName, viewId }),
    ),
  );

  return {
    sorts: viewSortIds.length,
    filters: viewFilterIds.length,
    filterGroups: viewFilterGroupIds.length,
  };
};

describe('upsertViewWidget on a view owned by an installed app', () => {
  let widgetId: string;
  let viewId: string;

  beforeEach(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'App owned widget view app',
      description: 'App shipping a widget view with sorts and filters',
      sourcePath: 'test-upsert-view-widget-app-owned-children',
    });

    await syncApplication({ manifest: buildManifest(), expectToFail: false });

    widgetId = await findIdByUniversalIdentifierOrThrow({
      table: 'pageLayoutWidget',
      universalIdentifier: TEST_WIDGET_ID,
    });
    viewId = await findIdByUniversalIdentifierOrThrow({
      table: 'view',
      universalIdentifier: TEST_VIEW_ID,
    });
  }, 60000);

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it.each([
    [ViewType.KANBAN_WIDGET, 'Kanban view must have a main group by field'],
    [ViewType.CALENDAR_WIDGET, 'Calendar view must have a calendar field'],
  ] as const)(
    'rejects a workspace override switching to %s without its required field',
    async (type, message) => {
      const { errors } = await upsertViewWidget({
        expectToFail: true,
        input: { widgetId, view: { type } },
      });

      expect(JSON.stringify(errors)).toContain(message);
    },
  );

  it('rejects grouping a Person view by Opportunity stage through a workspace override', async () => {
    const stageFieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: await findObjectMetadataIdByName('opportunity'),
      fieldName: 'stage',
    });

    const { errors } = await upsertViewWidget({
      expectToFail: true,
      input: {
        widgetId,
        view: { mainGroupByFieldMetadataId: stageFieldMetadataId },
      },
    });

    expect(JSON.stringify(errors)).toContain(
      'Group by field must belong to the view object',
    );
  });

  it('removes the app-owned sorts, filters and filter groups left out of the input, even after a sync', async () => {
    expect(await countViewChildren(viewId)).toEqual({
      sorts: 1,
      filters: 1,
      filterGroups: 1,
    });

    const { errors } = await upsertViewWidget({
      expectToFail: false,
      input: {
        widgetId,
        viewSorts: [],
        viewFilters: [],
        viewFilterGroups: [],
      },
    });

    expect(errors).toBeUndefined();
    expect(await countViewChildren(viewId)).toEqual({
      sorts: 0,
      filters: 0,
      filterGroups: 0,
    });

    await syncApplication({ manifest: buildManifest(), expectToFail: false });

    expect(await countViewChildren(viewId)).toEqual({
      sorts: 0,
      filters: 0,
      filterGroups: 0,
    });
  }, 60000);

  it('removes an app-owned filter while keeping its app-owned group', async () => {
    const viewFilterGroupId = await findIdByUniversalIdentifierOrThrow({
      table: 'viewFilterGroup',
      universalIdentifier: TEST_VIEW_FILTER_GROUP_ID,
    });

    const { errors } = await upsertViewWidget({
      expectToFail: false,
      input: {
        widgetId,
        viewFilterGroups: [{ id: viewFilterGroupId }],
        viewFilters: [],
      },
    });

    expect(errors).toBeUndefined();
    expect(await countViewChildren(viewId)).toEqual({
      sorts: 1,
      filters: 0,
      filterGroups: 1,
    });
  }, 60000);

  it('restores the app-owned filter and filter group when a previous input is saved again', async () => {
    const viewFilterId = await findIdByUniversalIdentifierOrThrow({
      table: 'viewFilter',
      universalIdentifier: TEST_VIEW_FILTER_ID,
    });
    const viewFilterGroupId = await findIdByUniversalIdentifierOrThrow({
      table: 'viewFilterGroup',
      universalIdentifier: TEST_VIEW_FILTER_GROUP_ID,
    });
    const fieldMetadataId = await findFieldMetadataIdByName({
      objectMetadataId: await findObjectMetadataIdByName('person'),
      fieldName: 'jobTitle',
    });

    await upsertViewWidget({
      expectToFail: false,
      input: { widgetId, viewFilters: [], viewFilterGroups: [] },
    });

    const { errors } = await upsertViewWidget({
      expectToFail: false,
      input: {
        widgetId,
        viewFilterGroups: [
          {
            id: viewFilterGroupId,
            logicalOperator: ViewFilterGroupLogicalOperator.OR,
          },
        ],
        viewFilters: [
          {
            id: viewFilterId,
            fieldMetadataId,
            operand: ViewFilterOperand.CONTAINS,
            value: 'designer',
            viewFilterGroupId,
            positionInViewFilterGroup: 0,
          },
        ],
      },
    });

    expect(errors).toBeUndefined();

    const { data: filters } = await findViewFilters({
      viewId,
      gqlFields: 'id value viewFilterGroupId',
      expectToFail: false,
    });
    const { data: filterGroups } = await findViewFilterGroups({
      viewId,
      gqlFields: 'id logicalOperator',
      expectToFail: false,
    });

    expect(filters.getViewFilters).toEqual([
      { id: viewFilterId, value: 'designer', viewFilterGroupId },
    ]);
    expect(filterGroups.getViewFilterGroups).toEqual([
      {
        id: viewFilterGroupId,
        logicalOperator: ViewFilterGroupLogicalOperator.OR,
      },
    ]);
  }, 60000);

  it('sorts by the field of the app again after sorting by another one', async () => {
    const personObjectId = await findObjectMetadataIdByName('person');
    const [jobTitleFieldId, createdAtFieldId] = await Promise.all(
      ['jobTitle', 'createdAt'].map((fieldName) =>
        findFieldMetadataIdByName({
          objectMetadataId: personObjectId,
          fieldName,
        }),
      ),
    );
    const appSortId = await findIdByUniversalIdentifierOrThrow({
      table: 'viewSort',
      universalIdentifier: TEST_VIEW_SORT_ID,
    });
    const saveSort = async (sort: { id: string; fieldMetadataId: string }) => {
      const { errors } = await upsertViewWidget({
        expectToFail: false,
        input: {
          widgetId,
          viewSorts: [{ ...sort, direction: ViewSortDirection.ASC }],
        },
      });

      expect(errors).toBeUndefined();

      const { data } = await findViewSorts({
        viewId,
        gqlFields: 'id fieldMetadataId direction',
        expectToFail: false,
      });

      return data.getViewSorts;
    };

    const [workspaceSort] = await saveSort({
      id: appSortId,
      fieldMetadataId: createdAtFieldId,
    });

    expect(workspaceSort.id).not.toBe(appSortId);
    expect(workspaceSort.fieldMetadataId).toBe(createdAtFieldId);
    expect(
      await saveSort({
        id: workspaceSort.id,
        fieldMetadataId: jobTitleFieldId,
      }),
    ).toEqual([
      {
        id: appSortId,
        fieldMetadataId: jobTitleFieldId,
        direction: ViewSortDirection.ASC,
      },
    ]);
  }, 60000);
});
