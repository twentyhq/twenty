import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { buildDefaultObjectManifest } from 'test/integration/metadata/suites/application/utils/build-default-object-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { deleteOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { findManyObjectMetadataWithIndexes } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata-with-indexes.util';
import { destroyOneViewFilterGroup } from 'test/integration/metadata/suites/view-filter-group/utils/destroy-one-view-filter-group.util';
import { findViewFilterGroups } from 'test/integration/metadata/suites/view-filter-group/utils/find-view-filter-groups.util';
import { updateOneViewFilterGroup } from 'test/integration/metadata/suites/view-filter-group/utils/update-one-view-filter-group.util';
import { findViewFilters } from 'test/integration/metadata/suites/view-filter/utils/find-view-filters.util';
import { updateOneViewFilter } from 'test/integration/metadata/suites/view-filter/utils/update-one-view-filter.util';
import { findViewGroups } from 'test/integration/metadata/suites/view-group/utils/find-view-groups.util';
import { updateOneViewGroup } from 'test/integration/metadata/suites/view-group/utils/update-one-view-group.util';
import { createOneViewSort } from 'test/integration/metadata/suites/view-sort/utils/create-one-view-sort.util';
import { destroyOneViewSort } from 'test/integration/metadata/suites/view-sort/utils/destroy-one-view-sort.util';
import { findViewSorts } from 'test/integration/metadata/suites/view-sort/utils/find-view-sorts.util';
import { updateOneViewSort } from 'test/integration/metadata/suites/view-sort/utils/update-one-view-sort.util';
import { findViews } from 'test/integration/metadata/suites/view/utils/find-views.util';
import { updateOneView } from 'test/integration/metadata/suites/view/utils/update-one-view.util';
import { type ViewManifest } from 'twenty-shared/application';
import {
  FieldMetadataType,
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
  ViewSortDirection,
  ViewType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

const TEST_APP_ID = uuidv4();
const TEST_ROLE_ID = uuidv4();
const STAGE_FIELD_ID = uuidv4();
const PRIORITY_FIELD_ID = uuidv4();
const CONTACT_NAME_FIELD_ID = uuidv4();
const VIEW_ID = uuidv4();
const VIEW_NAME = 'Customized prospects';
const STAGE_VALUES = ['TO_RESEARCH', 'TO_CONTACT'];
const PRIORITY_VALUES = ['LOW', 'HIGH'];

const buildOptions = (values: string[]) =>
  values.map((value, position) => ({
    id: uuidv4(),
    value,
    label: value,
    color: 'gray' as const,
    position,
  }));

const prospectObject = buildDefaultObjectManifest({
  applicationUniversalIdentifier: TEST_APP_ID,
  nameSingular: 'customizedProspect',
  namePlural: 'customizedProspects',
  labelSingular: 'Customized Prospect',
  labelPlural: 'Customized Prospects',
  description: 'A prospect shown in a view the workspace customizes',
  additionalFields: [
    {
      universalIdentifier: STAGE_FIELD_ID,
      type: FieldMetadataType.SELECT,
      name: 'stage',
      label: 'Stage',
      options: buildOptions(STAGE_VALUES),
    },
    {
      universalIdentifier: PRIORITY_FIELD_ID,
      type: FieldMetadataType.SELECT,
      name: 'priority',
      label: 'Priority',
      options: buildOptions(PRIORITY_VALUES),
    },
    {
      universalIdentifier: CONTACT_NAME_FIELD_ID,
      type: FieldMetadataType.FULL_NAME,
      name: 'contactName',
      label: 'Contact name',
    },
  ],
});

const FILTER_GROUP_ID = uuidv4();

const viewManifest: ViewManifest = {
  universalIdentifier: VIEW_ID,
  name: VIEW_NAME,
  objectUniversalIdentifier: prospectObject.universalIdentifier,
  type: ViewType.KANBAN,
  mainGroupByFieldMetadataUniversalIdentifier: STAGE_FIELD_ID,
  groups: STAGE_VALUES.map((fieldValue, position) => ({
    universalIdentifier: uuidv4(),
    fieldValue,
    position,
    isVisible: true,
  })),
  sorts: [
    {
      universalIdentifier: uuidv4(),
      fieldMetadataUniversalIdentifier: PRIORITY_FIELD_ID,
      direction: ViewSortDirection.ASC,
    },
  ],
  filterGroups: [
    {
      universalIdentifier: FILTER_GROUP_ID,
      logicalOperator: ViewFilterGroupLogicalOperator.AND,
    },
  ],
  filters: [
    {
      universalIdentifier: uuidv4(),
      fieldMetadataUniversalIdentifier: STAGE_FIELD_ID,
      operand: ViewFilterOperand.IS,
      value: ['TO_RESEARCH'],
      viewFilterGroupUniversalIdentifier: FILTER_GROUP_ID,
      positionInViewFilterGroup: 0,
    },
  ],
};

const syncView = (viewOverrides: Partial<ViewManifest> = {}) =>
  syncApplication({
    manifest: buildBaseManifest({
      appId: TEST_APP_ID,
      roleId: TEST_ROLE_ID,
      overrides: {
        objects: [prospectObject],
        views: [{ ...viewManifest, ...viewOverrides }],
      },
    }),
    expectToFail: false,
  });

const findObject = async () => {
  const object = (
    await findManyObjectMetadataWithIndexes({ expectToFail: false })
  ).find(
    ({ universalIdentifier }) =>
      universalIdentifier === prospectObject.universalIdentifier,
  );

  if (!isDefined(object)) {
    throw new Error('The object of the application was not synced');
  }

  return object;
};

const findFieldId = async (fieldName: string): Promise<string> => {
  const field = (await findObject()).fieldsList.find(
    ({ name }) => name === fieldName,
  );

  if (!isDefined(field)) {
    throw new Error(`Field ${fieldName} was not synced`);
  }

  return field.id;
};

const findViewId = async (): Promise<string> => {
  const { data } = await findViews({
    objectMetadataId: (await findObject()).id,
    expectToFail: false,
  });
  const view = data.getViews.find(({ name }) => name === VIEW_NAME);

  if (!isDefined(view)) {
    throw new Error('The view of the application was not synced');
  }

  return view.id;
};

const findGroups = async (viewId: string) => {
  const { data } = await findViewGroups({
    viewId,
    gqlFields: 'id fieldValue position isVisible isActive',
    expectToFail: false,
  });

  return data.getViewGroups;
};

const findSorts = async (viewId: string) => {
  const { data } = await findViewSorts({
    viewId,
    gqlFields: 'id fieldMetadataId direction subFieldName',
    expectToFail: false,
  });

  return data.getViewSorts;
};

const findFilters = async (viewId: string) => {
  const { data } = await findViewFilters({
    viewId,
    gqlFields: 'id fieldMetadataId operand value viewFilterGroupId',
    expectToFail: false,
  });

  return data.getViewFilters;
};

const findFilterGroups = async (viewId: string) => {
  const { data } = await findViewFilterGroups({
    viewId,
    gqlFields: 'id logicalOperator',
    expectToFail: false,
  });

  return data.getViewFilterGroups;
};

const groupViewBy = async ({
  viewId,
  fieldName,
}: {
  viewId: string;
  fieldName: string;
}) => {
  const { errors } = await updateOneView({
    viewId,
    input: {
      id: viewId,
      mainGroupByFieldMetadataId: await findFieldId(fieldName),
    },
    expectToFail: false,
  });

  expect(errors).toBeUndefined();
};

const saveView = async (toolArguments: Record<string, unknown>) => {
  const result = await callMcpTool({
    toolName: 'execute_tool',
    toolArguments: { toolName: 'save_view', arguments: toolArguments },
    token: API_KEY_ACCESS_TOKEN,
  });

  expect(result).toMatchObject({ isError: false });
};

const getGroupStates = (
  groups: { fieldValue: string; position: number; isVisible: boolean }[],
) =>
  [...groups]
    .sort((first, second) => first.position - second.position)
    .map(({ fieldValue, isVisible }) => ({ fieldValue, isVisible }));

const getSortedValues = (groups: { fieldValue: string }[]) =>
  groups.map(({ fieldValue }) => fieldValue).sort();

describe('Workspace customizations of the view of an application', () => {
  let viewId: string;

  beforeEach(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: TEST_APP_ID,
      name: 'Customized View Application',
      description: 'App shipping a view the workspace customizes',
      sourcePath: 'app-owned-view-children-overrides',
    });
    await syncView();

    viewId = await findViewId();
  }, 60000);

  afterEach(async () => {
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: TEST_APP_ID,
    });
  });

  it('keeps the edits of the workspace when the application syncs again', async () => {
    const [group] = (await findGroups(viewId)).filter(
      ({ fieldValue }) => fieldValue === 'TO_RESEARCH',
    );
    const [sort] = await findSorts(viewId);
    const [filter] = await findFilters(viewId);
    const [filterGroup] = await findFilterGroups(viewId);

    await updateOneViewGroup({
      input: { id: group.id, update: { position: 7, isVisible: false } },
      gqlFields: 'id',
      expectToFail: false,
    });
    await updateOneViewSort({
      input: { id: sort.id, update: { direction: ViewSortDirection.DESC } },
      gqlFields: 'id',
      expectToFail: false,
    });
    await updateOneViewFilter({
      input: { id: filter.id, update: { value: ['TO_CONTACT'] } },
      gqlFields: 'id',
      expectToFail: false,
    });
    await updateOneViewFilterGroup({
      id: filterGroup.id,
      input: {
        id: filterGroup.id,
        logicalOperator: ViewFilterGroupLogicalOperator.OR,
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    const { errors } = await syncView({
      groups: viewManifest.groups?.map((declaredGroup) => ({
        ...declaredGroup,
        position: declaredGroup.position + 1,
      })),
    });

    expect(errors).toBeUndefined();
    expect(await findGroups(viewId)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: group.id,
          position: 7,
          isVisible: false,
        }),
        expect.objectContaining({
          fieldValue: 'TO_CONTACT',
          position: 2,
          isVisible: true,
        }),
      ]),
    );
    expect(await findSorts(viewId)).toEqual([
      expect.objectContaining({
        id: sort.id,
        direction: ViewSortDirection.DESC,
      }),
    ]);
    expect(await findFilters(viewId)).toEqual([
      expect.objectContaining({ id: filter.id, value: ['TO_CONTACT'] }),
    ]);
    expect(await findFilterGroups(viewId)).toEqual([
      expect.objectContaining({
        id: filterGroup.id,
        logicalOperator: ViewFilterGroupLogicalOperator.OR,
      }),
    ]);
  }, 60000);

  it('keeps removed sorts and filters away when the application syncs again', async () => {
    const [sort] = await findSorts(viewId);
    const [filterGroup] = await findFilterGroups(viewId);

    await destroyOneViewSort({ input: { id: sort.id }, expectToFail: false });
    await destroyOneViewFilterGroup({
      id: filterGroup.id,
      expectToFail: false,
    });

    const { errors } = await syncView();

    expect(errors).toBeUndefined();
    expect(await findSorts(viewId)).toEqual([]);
    expect(await findFilters(viewId)).toEqual([]);
    expect(await findFilterGroups(viewId)).toEqual([]);
  }, 60000);

  it('lets the workspace sort again by the field of a removed sort', async () => {
    const [sort] = await findSorts(viewId);

    await destroyOneViewSort({ input: { id: sort.id }, expectToFail: false });

    const { errors } = await createOneViewSort({
      input: {
        viewId,
        fieldMetadataId: sort.fieldMetadataId,
        direction: ViewSortDirection.DESC,
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    expect(errors).toBeUndefined();
    expect(await findSorts(viewId)).toEqual([
      expect.objectContaining({
        fieldMetadataId: sort.fieldMetadataId,
        direction: ViewSortDirection.DESC,
      }),
    ]);
  }, 60000);

  it('syncs after the workspace grouped the view by another field', async () => {
    await groupViewBy({ viewId, fieldName: 'priority' });

    expect(getSortedValues(await findGroups(viewId))).toEqual(
      ['', ...PRIORITY_VALUES].sort(),
    );

    const { errors } = await syncView();

    expect(errors).toBeUndefined();
    expect(getSortedValues(await findGroups(viewId))).toEqual(
      ['', ...PRIORITY_VALUES].sort(),
    );
  }, 60000);

  it('reuses the groups of the application when the workspace groups by its field again', async () => {
    const initialGroups = await findGroups(viewId);

    await groupViewBy({ viewId, fieldName: 'priority' });
    await groupViewBy({ viewId, fieldName: 'stage' });

    const { errors } = await syncView();

    expect(errors).toBeUndefined();

    const groups = await findGroups(viewId);

    expect(getSortedValues(groups)).toEqual(['', ...STAGE_VALUES].sort());
    expect(groups.map(({ id }) => id)).toEqual(
      expect.arrayContaining(initialGroups.map(({ id }) => id)),
    );
  }, 60000);

  it('keeps the groups of another field apart from the ones of the application', async () => {
    const emptyGroupId = uuidv4();
    const buildGroups = (isEmptyGroupVisible: boolean) => [
      ...(viewManifest.groups ?? []),
      {
        universalIdentifier: emptyGroupId,
        fieldValue: '',
        position: 2,
        isVisible: isEmptyGroupVisible,
      },
    ];

    await syncView({ groups: buildGroups(true) });

    const initialGroups = await findGroups(viewId);

    await groupViewBy({ viewId, fieldName: 'priority' });

    const priorityGroups = await findGroups(viewId);
    const initialGroupIds = initialGroups.map(({ id }) => id);

    expect(getSortedValues(priorityGroups)).toEqual(
      ['', ...PRIORITY_VALUES].sort(),
    );
    expect(
      priorityGroups.filter(({ id }) => initialGroupIds.includes(id)),
    ).toEqual([]);

    const { errors } = await syncView({ groups: buildGroups(false) });

    expect(errors).toBeUndefined();
    expect(getGroupStates(await findGroups(viewId))).toEqual(
      getGroupStates(priorityGroups),
    );
  }, 60000);

  it('refuses edits that the elements of the application cannot take', async () => {
    const groups = await findGroups(viewId);
    const [group] = groups.filter(
      ({ fieldValue }) => fieldValue === 'TO_RESEARCH',
    );

    const refusedUpdates = [
      { isVisible: null as never },
      { position: null as never },
      { fieldValue: 'RENAMED' },
    ];

    for (const update of refusedUpdates) {
      const { errors } = await updateOneViewGroup({
        input: { id: group.id, update },
        gqlFields: 'id',
        expectToFail: true,
      });

      expect(errors).toBeDefined();
    }

    const [filterGroup] = await findFilterGroups(viewId);
    const { errors } = await updateOneViewFilterGroup({
      id: filterGroup.id,
      input: { id: filterGroup.id, logicalOperator: null as never },
      gqlFields: 'id',
      expectToFail: true,
    });

    expect(errors).toBeDefined();

    const [filter] = await findFilters(viewId);
    const { errors: filterErrors } = await updateOneViewFilter({
      input: {
        id: filter.id,
        update: {
          operand: ViewFilterOperand.IS_EMPTY,
          value: null as never,
        },
      },
      gqlFields: 'id',
      expectToFail: true,
    });

    expect(JSON.stringify(filterErrors)).toContain(
      'View filter value is required',
    );
    expect(await findGroups(viewId)).toEqual(groups);
    expect(await findViewId()).toBe(viewId);
  }, 60000);

  it('drops the sub field chosen by the workspace once the application sorts by another field', async () => {
    const sortId = uuidv4();

    await syncView({
      sorts: [
        {
          universalIdentifier: sortId,
          fieldMetadataUniversalIdentifier: CONTACT_NAME_FIELD_ID,
          direction: ViewSortDirection.ASC,
        },
      ],
    });

    const [sort] = await findSorts(viewId);

    await updateOneViewSort({
      input: {
        id: sort.id,
        update: {
          direction: ViewSortDirection.DESC,
          subFieldName: 'lastName',
        },
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    expect(await findSorts(viewId)).toEqual([
      { ...sort, direction: ViewSortDirection.DESC, subFieldName: 'lastName' },
    ]);

    const { errors } = await syncView({
      sorts: [
        {
          universalIdentifier: sortId,
          fieldMetadataUniversalIdentifier: STAGE_FIELD_ID,
          direction: ViewSortDirection.ASC,
        },
      ],
    });

    expect(errors).toBeUndefined();
    expect(await findSorts(viewId)).toEqual([
      {
        id: sort.id,
        fieldMetadataId: await findFieldId('stage'),
        direction: ViewSortDirection.DESC,
        subFieldName: null,
      },
    ]);
  }, 60000);

  it('refuses to move a filter into a removed filter group', async () => {
    const removedGroupId = uuidv4();

    await syncView({
      filterGroups: [
        ...(viewManifest.filterGroups ?? []),
        {
          universalIdentifier: removedGroupId,
          logicalOperator: ViewFilterGroupLogicalOperator.OR,
        },
      ],
    });

    const [filter] = await findFilters(viewId);
    const removedGroup = (await findFilterGroups(viewId)).find(
      ({ id }) => id !== filter.viewFilterGroupId,
    );

    if (!isDefined(removedGroup)) {
      throw new Error('The second filter group was not synced');
    }

    await destroyOneViewFilterGroup({
      id: removedGroup.id,
      expectToFail: false,
    });

    const { errors } = await updateOneViewFilter({
      input: {
        id: filter.id,
        update: { viewFilterGroupId: removedGroup.id },
      },
      gqlFields: 'id',
      expectToFail: true,
    });

    expect(JSON.stringify(errors)).toContain('View filter group not found');
    expect(await findFilters(viewId)).toEqual([filter]);
  }, 60000);

  it('keeps what save_view changed and removed when the application syncs again', async () => {
    const initialSorts = await findSorts(viewId);
    const [initialFilter] = await findFilters(viewId);

    await saveView({
      id: viewId,
      filters: [
        {
          fieldName: 'stage',
          operand: ViewFilterOperand.IS,
          value: ['TO_CONTACT'],
        },
      ],
      filterGroups: [],
      sorts: [],
    });

    const expectSavedView = async () => {
      expect(await findFilters(viewId)).toEqual([
        {
          ...initialFilter,
          value: ['TO_CONTACT'],
          viewFilterGroupId: null,
        },
      ]);
      expect(await findFilterGroups(viewId)).toEqual([]);
      expect(await findSorts(viewId)).toEqual([]);
    };

    await expectSavedView();

    const { errors } = await syncView();

    expect(errors).toBeUndefined();
    await expectSavedView();

    await saveView({
      id: viewId,
      sorts: [{ fieldName: 'priority', direction: ViewSortDirection.DESC }],
    });

    expect(await findSorts(viewId)).toEqual([
      { ...initialSorts[0], direction: ViewSortDirection.DESC },
    ]);
  }, 60000);

  it('arranges the groups save_view lists while it changes the grouping field', async () => {
    const initialGroups = await findGroups(viewId);

    await saveView({
      id: viewId,
      mainGroupByFieldName: 'priority',
      groups: [{ fieldValue: 'HIGH' }, { fieldValue: 'LOW' }],
    });

    expect(getGroupStates(await findGroups(viewId))).toEqual([
      { fieldValue: 'HIGH', isVisible: true },
      { fieldValue: 'LOW', isVisible: true },
      { fieldValue: '', isVisible: false },
    ]);

    await saveView({
      id: viewId,
      mainGroupByFieldName: 'stage',
      groups: [{ fieldValue: 'TO_CONTACT' }],
    });

    const { errors } = await syncView();

    expect(errors).toBeUndefined();

    const groups = await findGroups(viewId);

    expect(getGroupStates(groups)).toEqual([
      { fieldValue: 'TO_CONTACT', isVisible: true },
      { fieldValue: 'TO_RESEARCH', isVisible: false },
      { fieldValue: '', isVisible: false },
    ]);
    expect(groups.map(({ id }) => id)).toEqual(
      expect.arrayContaining(initialGroups.map(({ id }) => id)),
    );
  }, 60000);

  it('filters on the field of the application again once the field chosen by the workspace is gone', async () => {
    const [filter] = await findFilters(viewId);
    const object = await findObject();
    const { data } = await createOneFieldMetadata({
      input: {
        objectMetadataId: object.id,
        type: FieldMetadataType.TEXT,
        name: 'workspaceNote',
        label: 'Workspace note',
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id',
      expectToFail: false,
    });
    const workspaceFieldId = data.createOneField.id;

    await updateOneViewFilter({
      input: {
        id: filter.id,
        update: {
          fieldMetadataId: workspaceFieldId,
          operand: ViewFilterOperand.CONTAINS,
          value: 'hot',
        },
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    expect(await findFilters(viewId)).toEqual([
      expect.objectContaining({
        id: filter.id,
        fieldMetadataId: workspaceFieldId,
        operand: ViewFilterOperand.CONTAINS,
      }),
    ]);

    await updateOneFieldMetadata({
      input: {
        idToUpdate: workspaceFieldId,
        updatePayload: { isActive: false },
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    expect(await findFilters(viewId)).toEqual([filter]);

    await deleteOneFieldMetadata({
      input: { idToDelete: workspaceFieldId },
      expectToFail: false,
    });

    expect(await findFilters(viewId)).toEqual([filter]);
  }, 60000);

  it('removes the filter when neither the field of the workspace nor the one of the application is active', async () => {
    await syncView({
      sorts: [],
      filters: [
        {
          universalIdentifier: uuidv4(),
          fieldMetadataUniversalIdentifier: PRIORITY_FIELD_ID,
          operand: ViewFilterOperand.IS,
          value: ['LOW'],
        },
      ],
    });

    const [filter] = await findFilters(viewId);

    const { data } = await createOneFieldMetadata({
      input: {
        objectMetadataId: (await findObject()).id,
        type: FieldMetadataType.TEXT,
        name: 'workspaceNote',
        label: 'Workspace note',
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id',
      expectToFail: false,
    });
    const workspaceFieldId = data.createOneField.id;

    await updateOneViewFilter({
      input: {
        id: filter.id,
        update: {
          fieldMetadataId: workspaceFieldId,
          operand: ViewFilterOperand.CONTAINS,
          value: 'hot',
        },
      },
      gqlFields: 'id',
      expectToFail: false,
    });

    for (const idToUpdate of [
      await findFieldId('priority'),
      workspaceFieldId,
    ]) {
      const { errors } = await updateOneFieldMetadata({
        input: { idToUpdate, updatePayload: { isActive: false } },
        gqlFields: 'id',
        expectToFail: false,
      });

      expect(errors).toBeUndefined();
    }

    expect(await findFilters(viewId)).toEqual([]);
  }, 60000);
});
