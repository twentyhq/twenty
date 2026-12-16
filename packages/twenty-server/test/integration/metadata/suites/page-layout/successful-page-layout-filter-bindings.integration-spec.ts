import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { deleteOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { destroyOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/destroy-one-page-layout-widget.util';
import { updateOnePageLayoutWidget } from 'test/integration/metadata/suites/page-layout-widget/utils/update-one-page-layout-widget.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { FieldMetadataType } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { type UpdatePageLayoutFilterBindingInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/update-page-layout-filter-binding.input';

describe('Saving and cleaning up page layout filter bindings', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();
  const {
    buildCountWidget,
    buildDateFilter,
    getLayoutInput,
    getOpportunityWidget,
    gqlFields,
    reloadLayout,
  } = fixture;

  it.each([false, true])(
    'switches off an incompatible binding on save (existing binding sent: %s)',
    async (shouldSendExistingBinding) => {
      const widget = getOpportunityWidget();
      const filter = buildDateFilter();
      const filters = [
        {
          ...filter,
          bindings: [
            {
              pageLayoutWidgetId: widget.id,
              fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
            },
          ],
        },
      ];
      const { errors: setupErrors } =
        await updateOnePageLayoutWithTabsAndWidgets({
          input: {
            ...getLayoutInput(widget),
            filters,
          },
        });

      expect(setupErrors).toBeUndefined();

      const repurposedWidget = {
        ...buildCountWidget({
          tabId: widget.pageLayoutTabId,
          ...fixture.task,
          title: 'Tasks',
          column: 0,
        }),
        id: widget.id,
      };
      const { data, errors } = await updateOnePageLayoutWithTabsAndWidgets({
        input: {
          ...getLayoutInput(repurposedWidget),
          ...(shouldSendExistingBinding && { filters }),
        },
        gqlFields: `${fixture.gqlFields} tabs { widgets { id objectMetadataId } }`,
      });

      expect(errors).toBeUndefined();
      expect(data.updatePageLayoutWithTabsAndWidgets).toMatchObject({
        filters: [{ id: filter.id, bindings: [] }],
        tabs: [
          {
            widgets: [
              {
                id: widget.id,
                objectMetadataId: fixture.task.objectMetadataId,
              },
            ],
          },
        ],
      });

      const { errors: restoreErrors } = await updateOnePageLayoutWidget({
        input: widget,
        gqlFields: 'id',
      });

      expect(restoreErrors).toBeUndefined();
      expect(await reloadLayout()).toMatchObject({
        filters: [{ id: filter.id, bindings: [] }],
      });
    },
  );

  it('keeps a binding that picks the new date field when its widget switches object in the same save', async () => {
    const widget = getOpportunityWidget();
    const filter = buildDateFilter();
    const { errors: setupErrors } = await updateOnePageLayoutWithTabsAndWidgets(
      {
        input: {
          ...getLayoutInput(widget),
          filters: [
            {
              ...filter,
              bindings: [
                {
                  pageLayoutWidgetId: widget.id,
                  fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
                },
              ],
            },
          ],
        },
      },
    );

    expect(setupErrors).toBeUndefined();

    const savedBindingId = (await reloadLayout())?.filters?.[0]?.bindings?.[0]
      ?.id;
    const taskBinding = {
      pageLayoutWidgetId: widget.id,
      fieldMetadataId: fixture.task.dateFieldMetadataId,
    };
    const { data, errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput({
          ...buildCountWidget({
            tabId: widget.pageLayoutTabId,
            ...fixture.task,
            title: 'Tasks',
            column: 0,
          }),
          id: widget.id,
        }),
        filters: [{ ...filter, bindings: [taskBinding] }],
      },
      gqlFields: `${gqlFields} tabs { widgets { id objectMetadataId } }`,
    });
    const expectedFilters = [
      { id: filter.id, bindings: [{ id: savedBindingId, ...taskBinding }] },
    ];

    expect(errors).toBeUndefined();
    expect(savedBindingId).toBeDefined();
    expect(data.updatePageLayoutWithTabsAndWidgets).toMatchObject({
      filters: expectedFilters,
      tabs: [
        {
          widgets: [
            { id: widget.id, objectMetadataId: fixture.task.objectMetadataId },
          ],
        },
      ],
    });
    expect(await reloadLayout()).toMatchObject({ filters: expectedFilters });
  });

  it('disables an incompatible binding when a repurposed widget is reactivated', async () => {
    const widget = getOpportunityWidget();
    const filter = buildDateFilter();

    await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(widget),
        filters: [
          {
            ...filter,
            bindings: [
              {
                pageLayoutWidgetId: widget.id,
                fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
              },
            ],
          },
        ],
      },
    });

    const taskWidget = buildCountWidget({
      tabId: widget.pageLayoutTabId,
      ...fixture.task,
      title: 'Tasks',
      column: 0,
    });

    await updateOnePageLayoutWidget({
      input: { ...taskWidget, id: widget.id, isActive: false },
      gqlFields: 'id',
    });

    const { data } = await updateOnePageLayoutWidget({
      input: { id: widget.id, isActive: true },
      gqlFields: 'id isActive',
    });

    expect(data.updatePageLayoutWidget).toMatchObject({ isActive: true });
    expect(await reloadLayout()).toMatchObject({
      filters: [{ id: filter.id, bindings: [] }],
    });

    await updateOnePageLayoutWidget({ input: widget, gqlFields: 'id' });

    expect(await reloadLayout()).toMatchObject({
      filters: [{ id: filter.id, bindings: [] }],
    });
  });

  it('saves one date filter against new widgets on an existing tab and a new tab', async () => {
    const { errors: setupErrors } = await updateOnePageLayoutWithTabsAndWidgets(
      {
        input: getLayoutInput(),
      },
    );

    expect(setupErrors).toBeUndefined();

    const opportunityWidget = getOpportunityWidget();
    const taskTabId = v4();
    const taskWidget = buildCountWidget({
      tabId: taskTabId,
      ...fixture.task,
      title: 'Tasks',
      column: 0,
    });
    const filter = buildDateFilter();
    const layoutWithExistingTab = getLayoutInput(opportunityWidget);
    const layoutInput = {
      ...layoutWithExistingTab,
      tabs: [
        ...layoutWithExistingTab.tabs,
        {
          id: taskTabId,
          title: 'Tasks',
          position: 1,
          widgets: [taskWidget],
        },
      ],
    };
    const bindings = [
      {
        pageLayoutWidgetId: opportunityWidget.id,
        fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
      },
      {
        pageLayoutWidgetId: taskWidget.id,
        fieldMetadataId: fixture.task.dateFieldMetadataId,
      },
    ];
    const { data, errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: { ...layoutInput, filters: [{ ...filter, bindings }] },
      gqlFields,
    });

    expect(errors).toBeUndefined();

    const savedFilters = data.updatePageLayoutWithTabsAndWidgets.filters;

    expect(savedFilters).toEqual([
      {
        id: filter.id,
        label: filter.label,
        bindings: expect.arrayContaining(
          bindings.map((binding) => ({ ...binding, id: expect.any(String) })),
        ),
      },
    ]);
    expect(savedFilters?.[0]?.bindings).toHaveLength(2);
    expect((await reloadLayout())?.filters).toEqual(savedFilters);

    const { errors: retryErrors } = await updateOnePageLayoutWithTabsAndWidgets(
      {
        input: { ...layoutInput, filters: [{ ...filter, bindings }] },
      },
    );

    expect(retryErrors).toBeUndefined();
    expect((await reloadLayout())?.filters).toEqual(savedFilters);

    const replaceOpportunityBindingDateField = <
      TBinding extends UpdatePageLayoutFilterBindingInput,
    >(
      binding: TBinding,
    ) =>
      binding.pageLayoutWidgetId === opportunityWidget.id
        ? {
            ...binding,
            fieldMetadataId: fixture.opportunity.createdAtFieldMetadataId,
          }
        : binding;
    const { errors: updateErrors } =
      await updateOnePageLayoutWithTabsAndWidgets({
        input: {
          ...layoutInput,
          filters: [
            {
              ...filter,
              bindings: bindings.map(replaceOpportunityBindingDateField),
            },
          ],
        },
      });

    expect(updateErrors).toBeUndefined();

    const updatedFilters = savedFilters?.map((savedFilter) => ({
      ...savedFilter,
      bindings: savedFilter.bindings.map(replaceOpportunityBindingDateField),
    }));

    expect((await reloadLayout())?.filters).toEqual(updatedFilters);

    const { errors: preserveErrors } =
      await updateOnePageLayoutWithTabsAndWidgets({
        input: { ...layoutInput, filters: [filter] },
      });

    expect(preserveErrors).toBeUndefined();
    expect((await reloadLayout())?.filters).toEqual(updatedFilters);

    const { errors: clearErrors } = await updateOnePageLayoutWithTabsAndWidgets(
      {
        input: { ...layoutInput, filters: [{ ...filter, bindings: [] }] },
      },
    );

    expect(clearErrors).toBeUndefined();
    expect((await reloadLayout())?.filters).toEqual([
      { id: filter.id, label: filter.label, bindings: [] },
    ]);
  });

  it('keeps a binding hidden by a deactivated field when the filter bindings are saved', async () => {
    const { data, errors } = await createOneFieldMetadata({
      input: {
        objectMetadataId: fixture.opportunity.objectMetadataId,
        type: FieldMetadataType.DATE,
        name: 'dashboardHiddenBindingDate',
        label: 'Dashboard hidden binding date',
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id',
    });

    expect(errors).toBeUndefined();

    const fieldMetadataId = data.createOneField.id;
    const widget = getOpportunityWidget();
    const filter = buildDateFilter();
    const setFieldActive = (isActive: boolean) =>
      updateOneFieldMetadata({
        expectToFail: false,
        input: { idToUpdate: fieldMetadataId, updatePayload: { isActive } },
      });

    try {
      await updateOnePageLayoutWithTabsAndWidgets({
        input: {
          ...getLayoutInput(widget),
          filters: [
            {
              ...filter,
              bindings: [{ pageLayoutWidgetId: widget.id, fieldMetadataId }],
            },
          ],
        },
      });
      await setFieldActive(false);

      expect((await reloadLayout())?.filters?.[0]?.bindings).toEqual([]);

      const { errors: saveErrors } =
        await updateOnePageLayoutWithTabsAndWidgets({
          input: {
            ...getLayoutInput(widget),
            filters: [{ ...filter, bindings: [] }],
          },
        });

      expect(saveErrors).toBeUndefined();

      await setFieldActive(true);

      expect((await reloadLayout())?.filters?.[0]?.bindings).toMatchObject([
        { pageLayoutWidgetId: widget.id, fieldMetadataId },
      ]);
    } finally {
      await setFieldActive(false);
      await deleteOneFieldMetadata({
        expectToFail: false,
        input: { idToDelete: fieldMetadataId },
      });
    }
  });

  it('keeps the date filter when its widget is deleted', async () => {
    const widget = getOpportunityWidget();
    const filter = buildDateFilter();
    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(widget),
        filters: [
          {
            ...filter,
            bindings: [
              {
                pageLayoutWidgetId: widget.id,
                fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
              },
            ],
          },
        ],
      },
    });

    expect(errors).toBeUndefined();
    expect((await reloadLayout())?.filters?.[0]?.bindings).toHaveLength(1);

    const { data, errors: deleteErrors } = await destroyOnePageLayoutWidget({
      input: { id: widget.id },
    });

    expect(deleteErrors).toBeUndefined();
    expect(data.destroyPageLayoutWidget).toBe(true);
    expect((await reloadLayout())?.filters).toEqual([
      { id: filter.id, label: filter.label, bindings: [] },
    ]);

    const { errors: recreateErrors } =
      await updateOnePageLayoutWithTabsAndWidgets({
        input: getLayoutInput(widget),
      });

    expect(recreateErrors).toBeUndefined();
    expect((await reloadLayout())?.filters).toEqual([
      { id: filter.id, label: filter.label, bindings: [] },
    ]);
  });

  it('keeps the date filter when its date-only field is deleted', async () => {
    const { data, errors } = await createOneFieldMetadata({
      input: {
        objectMetadataId: fixture.opportunity.objectMetadataId,
        type: FieldMetadataType.DATE,
        name: 'dashboardBindingDate',
        label: 'Dashboard binding date',
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id',
    });

    expect(errors).toBeUndefined();

    const fieldMetadataId = data.createOneField.id;
    const widget = getOpportunityWidget();
    const filter = buildDateFilter();

    try {
      const { errors: saveErrors } =
        await updateOnePageLayoutWithTabsAndWidgets({
          input: {
            ...getLayoutInput(widget),
            filters: [
              {
                ...filter,
                bindings: [{ pageLayoutWidgetId: widget.id, fieldMetadataId }],
              },
            ],
          },
        });

      expect(saveErrors).toBeUndefined();
      expect((await reloadLayout())?.filters?.[0]?.bindings).toHaveLength(1);
    } finally {
      await updateOneFieldMetadata({
        expectToFail: false,
        input: {
          idToUpdate: fieldMetadataId,
          updatePayload: { isActive: false },
        },
      });
      const { errors: deleteErrors } = await deleteOneFieldMetadata({
        expectToFail: false,
        input: { idToDelete: fieldMetadataId },
      });

      expect(deleteErrors).toBeUndefined();
    }

    expect((await reloadLayout())?.filters).toEqual([
      { id: filter.id, label: filter.label, bindings: [] },
    ]);
  });
});
