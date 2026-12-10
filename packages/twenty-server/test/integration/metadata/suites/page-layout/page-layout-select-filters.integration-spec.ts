import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { deleteOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { FieldMetadataType, ViewFilterOperand } from 'twenty-shared/types';

import { PageLayoutFilterType } from 'src/engine/metadata-modules/page-layout-filter/enums/page-layout-filter-type.enum';

const SELECT_FILTER_GQL_FIELDS = `
  name
  filters {
    id
    type
    fieldMetadataId
    defaultValue {
      operand
      value
    }
    bindings {
      pageLayoutWidgetId
      fieldMetadataId
    }
  }
`;

describe('Page layout select filters', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();
  const {
    buildCountWidget,
    buildDateFilter,
    buildSelectFilter,
    dashboardName,
    getLayoutInput,
    getOpportunityWidget,
  } = fixture;

  let multiSelectFieldMetadataId: string;

  beforeAll(async () => {
    const { data, errors } = await createOneFieldMetadata({
      input: {
        objectMetadataId: fixture.opportunity.objectMetadataId,
        type: FieldMetadataType.MULTI_SELECT,
        name: 'dashboardFilterChannels',
        label: 'Dashboard filter channels',
        isLabelSyncedWithName: false,
        options: [
          { label: 'Email', value: 'EMAIL', color: 'blue', position: 0 },
          { label: 'Phone', value: 'PHONE', color: 'green', position: 1 },
        ],
      },
      gqlFields: 'id',
    });

    expect(errors).toBeUndefined();

    multiSelectFieldMetadataId = data.createOneField.id;
  });

  afterAll(async () => {
    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: multiSelectFieldMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneFieldMetadata({
      expectToFail: false,
      input: { idToDelete: multiSelectFieldMetadataId },
    });
  });

  const reloadLayout = async () => {
    const { data, errors } = await findOnePageLayout({
      input: { id: getLayoutInput().id },
      gqlFields: SELECT_FILTER_GQL_FIELDS,
    });

    expect(errors).toBeUndefined();

    return data.getPageLayout;
  };

  it('saves a select filter with its source field, default and select bindings', async () => {
    const opportunityWidget = getOpportunityWidget();
    const taskWidget = buildCountWidget({
      tabId: opportunityWidget.pageLayoutTabId,
      ...fixture.task,
      title: 'Tasks',
      column: 1,
    });
    const filter = {
      ...buildSelectFilter(fixture.opportunity.selectFieldMetadataId),
      defaultValue: {
        operand: ViewFilterOperand.IS,
        value: JSON.stringify(['PROPOSAL', 'CUSTOMER']),
      },
    };
    const bindings = [
      {
        pageLayoutWidgetId: opportunityWidget.id,
        fieldMetadataId: multiSelectFieldMetadataId,
      },
      {
        pageLayoutWidgetId: taskWidget.id,
        fieldMetadataId: fixture.task.selectFieldMetadataId,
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
      filters: [{ ...savedFilter, bindings: expect.arrayContaining(bindings) }],
    });
  });

  it.each([
    {
      title: 'a select filter without a source field',
      message: "Choose the select field the filter's options come from",
      getFilter: () => ({
        ...buildSelectFilter(fixture.opportunity.selectFieldMetadataId),
        fieldMetadataId: null,
      }),
    },
    {
      title: 'a select filter whose source field is not a select field',
      message: 'Choose a select or multi-select field',
      getFilter: () =>
        buildSelectFilter(fixture.opportunity.textFieldMetadataId),
    },
    {
      title: 'a select default with an option the source field does not have',
      message: 'Filter uses a select option that does not exist',
      getFilter: () => ({
        ...buildSelectFilter(fixture.opportunity.selectFieldMetadataId),
        defaultValue: {
          operand: ViewFilterOperand.IS,
          value: JSON.stringify(['NOT_A_STAGE']),
        },
      }),
    },
    {
      title: 'a select default with a date operand',
      message: 'Filter operand is not supported for this field type',
      getFilter: () => ({
        ...buildSelectFilter(fixture.opportunity.selectFieldMetadataId),
        defaultValue: {
          operand: ViewFilterOperand.IS_AFTER,
          value: '2026-12-01',
        },
      }),
    },
    {
      title: 'a date filter with a source field',
      message: 'Choose the date field on each widget binding',
      getFilter: () => ({
        ...buildDateFilter(),
        fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
      }),
    },
  ])('does not save $title', async ({ getFilter, message }) => {
    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(),
        name: 'Invalid select filter edit',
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

  it('rejects a select filter binding to a non-select field', async () => {
    const widget = getOpportunityWidget();

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(widget),
        filters: [
          {
            ...buildSelectFilter(fixture.opportunity.selectFieldMetadataId),
            bindings: [
              {
                pageLayoutWidgetId: widget.id,
                fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
              },
            ],
          },
        ],
      },
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions).toMatchObject({
      code: 'BAD_USER_INPUT',
      userFriendlyMessage: 'Choose a select or multi-select field.',
    });
  });

  it('keeps the type of a saved filter', async () => {
    const filter = buildDateFilter();
    const { errors: setupErrors } = await updateOnePageLayoutWithTabsAndWidgets(
      { input: { ...getLayoutInput(), filters: [filter] } },
    );

    expect(setupErrors).toBeUndefined();

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(),
        filters: [
          {
            ...filter,
            type: PageLayoutFilterType.SELECT,
            fieldMetadataId: fixture.opportunity.selectFieldMetadataId,
          },
        ],
      },
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions).toMatchObject({
      code: 'METADATA_VALIDATION_FAILED',
      userFriendlyMessage: "A filter's type cannot be changed",
    });
    expect((await reloadLayout())?.filters).toMatchObject([
      { id: filter.id, type: PageLayoutFilterType.DATE, fieldMetadataId: null },
    ]);
  });
});
