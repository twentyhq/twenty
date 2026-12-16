import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { ViewFilterOperand } from 'twenty-shared/types';
import { v4 } from 'uuid';

const RELATION_FILTER_GQL_FIELDS = `
  name
  filters {
    id
    type
    fieldMetadataId
    targetObjectMetadataId
    defaultValue {
      operand
      value
    }
    bindings {
      pageLayoutWidgetId
      fieldMetadataId
      relationTargetFieldMetadataId
      subFieldName
    }
  }
`;

const ME_VALUE = JSON.stringify({
  isCurrentWorkspaceMemberSelected: true,
  selectedRecordIds: [],
});

describe('Page layout relation filters', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();
  const {
    buildCountWidget,
    buildDateFilter,
    buildRelationFilter,
    dashboardName,
    getLayoutInput,
    getOpportunityWidget,
  } = fixture;

  const getWorkspaceMemberObjectMetadataId = () =>
    fixture.objectMetadataIdByNameSingular.workspaceMember;
  const getCompanyObjectMetadataId = () =>
    fixture.objectMetadataIdByNameSingular.company;

  const reloadLayout = async () => {
    const { data, errors } = await findOnePageLayout({
      input: { id: getLayoutInput().id },
      gqlFields: RELATION_FILTER_GQL_FIELDS,
    });

    expect(errors).toBeUndefined();

    return data.getPageLayout;
  };

  it('saves a relation filter with its target object, a Me default and relation bindings', async () => {
    const opportunityWidget = getOpportunityWidget();
    const taskWidget = buildCountWidget({
      tabId: opportunityWidget.pageLayoutTabId,
      ...fixture.task,
      title: 'Tasks',
      column: 1,
    });
    const filter = {
      ...buildRelationFilter(getWorkspaceMemberObjectMetadataId()),
      defaultValue: { operand: ViewFilterOperand.IS, value: ME_VALUE },
    };
    const bindings = [
      {
        pageLayoutWidgetId: opportunityWidget.id,
        fieldMetadataId: fixture.opportunity.findFieldId('owner'),
        relationTargetFieldMetadataId: null,
        subFieldName: null,
      },
      {
        pageLayoutWidgetId: taskWidget.id,
        fieldMetadataId: fixture.task.findFieldId('assignee'),
        relationTargetFieldMetadataId: null,
        subFieldName: null,
      },
    ];

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(opportunityWidget, taskWidget),
        filters: [{ ...filter, bindings }],
      },
    });

    expect(errors).toBeUndefined();

    const { label: _label, position: _position, ...savedFilter } = filter;

    expect(await reloadLayout()).toEqual({
      name: dashboardName,
      filters: [
        {
          ...savedFilter,
          fieldMetadataId: null,
          bindings: expect.arrayContaining(bindings),
        },
      ],
    });
  });

  it.each([
    {
      title: "Created by's workspace member",
      getBinding: () => ({
        fieldMetadataId: fixture.opportunity.findFieldId('createdBy'),
        relationTargetFieldMetadataId: null,
        subFieldName: 'workspaceMemberId',
      }),
    },
    {
      title: "the company's account owner",
      getBinding: () => ({
        fieldMetadataId: fixture.opportunity.findFieldId('company'),
        relationTargetFieldMetadataId:
          fixture.company.findFieldId('accountOwner'),
        subFieldName: null,
      }),
    },
  ])('saves a workspace member binding to $title', async ({ getBinding }) => {
    const widget = getOpportunityWidget();
    const binding = { pageLayoutWidgetId: widget.id, ...getBinding() };

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(widget),
        filters: [
          {
            ...buildRelationFilter(getWorkspaceMemberObjectMetadataId()),
            bindings: [binding],
          },
        ],
      },
    });

    expect(errors).toBeUndefined();
    expect((await reloadLayout())?.filters).toMatchObject([
      { bindings: [binding] },
    ]);
  });

  it('saves a relation default with chosen records', async () => {
    const filter = {
      ...buildRelationFilter(getCompanyObjectMetadataId()),
      defaultValue: {
        operand: ViewFilterOperand.IS_NOT,
        value: JSON.stringify({ selectedRecordIds: [v4()] }),
      },
    };

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: { ...getLayoutInput(), filters: [filter] },
    });

    expect(errors).toBeUndefined();
    expect((await reloadLayout())?.filters).toMatchObject([
      { defaultValue: filter.defaultValue },
    ]);
  });

  it.each([
    {
      title: 'a relation filter without a target object',
      message: "Choose the object the filter's records come from",
      getFilter: () => ({
        ...buildRelationFilter(getWorkspaceMemberObjectMetadataId()),
        targetObjectMetadataId: null,
      }),
    },
    {
      title: 'a relation filter with a source field',
      message: 'Choose the field on each widget binding',
      getFilter: () => ({
        ...buildRelationFilter(getWorkspaceMemberObjectMetadataId()),
        fieldMetadataId: fixture.opportunity.selectFieldMetadataId,
      }),
    },
    {
      title: 'a date filter with a target object',
      message: 'Only a relation filter picks records from an object',
      getFilter: () => ({
        ...buildDateFilter(),
        targetObjectMetadataId: getWorkspaceMemberObjectMetadataId(),
      }),
    },
    {
      title: 'a Me default on a filter whose records are not workspace members',
      message: 'Me is only available for workspace members',
      getFilter: () => ({
        ...buildRelationFilter(getCompanyObjectMetadataId()),
        defaultValue: { operand: ViewFilterOperand.IS, value: ME_VALUE },
      }),
    },
  ])('does not save $title', async ({ getFilter, message }) => {
    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(),
        name: 'Invalid relation filter edit',
        filters: [getFilter()],
      },
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions).toMatchObject({
      code: 'METADATA_VALIDATION_FAILED',
      userFriendlyMessage: message,
    });
    expect(await reloadLayout()).toEqual({ name: dashboardName, filters: [] });
  });

  it('rejects a relation filter binding to a relation to another object', async () => {
    const widget = getOpportunityWidget();

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(widget),
        filters: [
          {
            ...buildRelationFilter(getWorkspaceMemberObjectMetadataId()),
            bindings: [
              {
                pageLayoutWidgetId: widget.id,
                fieldMetadataId: fixture.opportunity.findFieldId('company'),
              },
            ],
          },
        ],
      },
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions).toMatchObject({
      code: 'BAD_USER_INPUT',
      userFriendlyMessage:
        "Choose a relation field pointing to the filter's object.",
    });
  });

  it.each([
    {
      title: 'a field that is not on the related record',
      message: 'Choose an active field on the related record.',
      getBinding: () => ({
        fieldMetadataId: fixture.opportunity.findFieldId('company'),
        relationTargetFieldMetadataId: fixture.opportunity.findFieldId('owner'),
      }),
    },
    {
      title: 'a field that is not a relation',
      message: 'Choose a relation field to filter on a related record.',
      getBinding: () => ({
        fieldMetadataId: fixture.opportunity.textFieldMetadataId,
        relationTargetFieldMetadataId:
          fixture.company.findFieldId('accountOwner'),
      }),
    },
  ])(
    'rejects a binding that reaches the record through $title',
    async ({ getBinding, message }) => {
      const widget = getOpportunityWidget();

      const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
        input: {
          ...getLayoutInput(widget),
          filters: [
            {
              ...buildRelationFilter(getWorkspaceMemberObjectMetadataId()),
              bindings: [{ pageLayoutWidgetId: widget.id, ...getBinding() }],
            },
          ],
        },
        expectToFail: true,
      });

      expect(errors?.[0]?.extensions).toMatchObject({
        code: 'BAD_USER_INPUT',
        userFriendlyMessage: message,
      });
    },
  );

  it('keeps the target object of a saved filter', async () => {
    const filter = buildRelationFilter(getWorkspaceMemberObjectMetadataId());
    const { errors: setupErrors } = await updateOnePageLayoutWithTabsAndWidgets(
      { input: { ...getLayoutInput(), filters: [filter] } },
    );

    expect(setupErrors).toBeUndefined();

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(),
        filters: [
          { ...filter, targetObjectMetadataId: getCompanyObjectMetadataId() },
        ],
      },
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions).toMatchObject({
      code: 'METADATA_VALIDATION_FAILED',
      userFriendlyMessage: "A filter's object cannot be changed",
    });
    expect((await reloadLayout())?.filters).toMatchObject([
      {
        id: filter.id,
        targetObjectMetadataId: getWorkspaceMemberObjectMetadataId(),
      },
    ]);
  });

  it('refuses clearing the target object of a saved filter', async () => {
    const filter = buildRelationFilter(getWorkspaceMemberObjectMetadataId());
    const { errors: setupErrors } = await updateOnePageLayoutWithTabsAndWidgets(
      { input: { ...getLayoutInput(), filters: [filter] } },
    );

    expect(setupErrors).toBeUndefined();

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(),
        filters: [{ ...filter, targetObjectMetadataId: null }],
      },
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions).toMatchObject({
      code: 'METADATA_VALIDATION_FAILED',
      userFriendlyMessage: "A filter's object cannot be changed",
    });
    expect((await reloadLayout())?.filters).toMatchObject([
      {
        id: filter.id,
        targetObjectMetadataId: getWorkspaceMemberObjectMetadataId(),
      },
    ]);
  });

  it('removes the filter when its target object is deleted', async () => {
    const suffix = Date.now().toString().slice(-8);
    const { data } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: `dashboardFilterTarget${suffix}`,
        namePlural: `dashboardFilterTargets${suffix}`,
        labelSingular: `Dashboard Filter Target ${suffix}`,
        labelPlural: `Dashboard Filter Targets ${suffix}`,
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id',
    });
    const filter = buildRelationFilter(data.createOneObject.id);

    const { errors: setupErrors } = await updateOnePageLayoutWithTabsAndWidgets(
      { input: { ...getLayoutInput(), filters: [filter] } },
    );

    expect(setupErrors).toBeUndefined();

    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: data.createOneObject.id },
    });

    expect((await reloadLayout())?.filters).toEqual([]);
  });
});
