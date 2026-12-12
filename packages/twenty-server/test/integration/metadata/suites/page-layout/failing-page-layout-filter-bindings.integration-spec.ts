import { destroyOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/destroy-one-page-layout.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgetsQueryFactory } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets-query-factory.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { v4 } from 'uuid';

describe('Rejecting invalid page layout filter bindings', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();
  const {
    buildDateFilter,
    buildLayoutInput,
    createTestDashboardLayout,
    dashboardName,
    getLayoutInput,
    getOpportunityWidget,
    reloadLayout,
  } = fixture;

  it.each([
    [
      'a non-date field on the widget object',
      () => fixture.opportunity.textFieldMetadataId,
      'Choose a date or date-time field.',
    ],
    [
      'a date field on a different object',
      () => fixture.task.dateFieldMetadataId,
      "Choose an active field from the widget's object.",
    ],
  ])(
    'rolls back a dashboard edit that binds to %s',
    async (_, getFieldId, message) => {
      const widget = getOpportunityWidget();
      const filter = buildDateFilter();

      const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
        input: {
          ...getLayoutInput(widget),
          name: 'Invalid dashboard edit',
          filters: [
            {
              ...filter,
              bindings: [
                {
                  pageLayoutWidgetId: widget.id,
                  fieldMetadataId: getFieldId(),
                },
              ],
            },
          ],
        },
        expectToFail: true,
      });

      expect(errors?.[0]?.extensions).toMatchObject({
        code: 'BAD_USER_INPUT',
        userFriendlyMessage: message,
      });
      expect(await reloadLayout()).toEqual({
        name: dashboardName,
        filters: [],
      });
    },
  );

  it('rejects a widget owned by another layout', async () => {
    const otherLayoutId = await createTestDashboardLayout();
    const otherTabId = v4();
    const widget = getOpportunityWidget(otherTabId);

    try {
      const { errors: setupErrors } =
        await updateOnePageLayoutWithTabsAndWidgets({
          input: buildLayoutInput({
            pageLayoutId: otherLayoutId,
            tabId: otherTabId,
            widgets: [widget],
          }),
        });

      expect(setupErrors).toBeUndefined();

      const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
        input: {
          ...getLayoutInput(),
          filters: [
            {
              ...buildDateFilter(),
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

      expect(errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
      expect((await reloadLayout())?.filters).toEqual([]);
    } finally {
      await destroyOnePageLayout({ input: { id: otherLayoutId } });
    }
  });

  it('preserves a binding when the same save would move its widget to another layout', async () => {
    const otherLayoutId = await createTestDashboardLayout();
    const otherTabId = v4();
    const widget = getOpportunityWidget();
    const binding = {
      pageLayoutWidgetId: widget.id,
      fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
    };
    const filters = [{ ...buildDateFilter(), bindings: [binding] }];

    try {
      const { errors: otherLayoutErrors } =
        await updateOnePageLayoutWithTabsAndWidgets({
          input: buildLayoutInput({
            pageLayoutId: otherLayoutId,
            tabId: otherTabId,
            widgets: [],
          }),
        });

      expect(otherLayoutErrors).toBeUndefined();

      const { errors: setupErrors } =
        await updateOnePageLayoutWithTabsAndWidgets({
          input: { ...getLayoutInput(widget), filters },
        });

      expect(setupErrors).toBeUndefined();

      const originalLayout = await reloadLayout();

      expect(originalLayout?.filters?.[0]?.bindings).toHaveLength(1);

      const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
        input: {
          ...getLayoutInput({ ...widget, pageLayoutTabId: otherTabId }),
          name: 'Invalid dashboard edit',
          filters,
        },
        expectToFail: true,
      });

      expect(errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
      expect(await reloadLayout()).toEqual(originalLayout);
    } finally {
      await destroyOnePageLayout({ input: { id: otherLayoutId } });
    }
  });

  it('rejects an explicit null binding list', async () => {
    const request = updateOnePageLayoutWithTabsAndWidgetsQueryFactory({
      input: getLayoutInput(),
    });

    const { body } = await makeMetadataApiRequest({
      ...request,
      variables: {
        ...request.variables,
        input: {
          ...request.variables.input,
          filters: [{ ...buildDateFilter(), bindings: null }],
        },
      },
    });

    expect(body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('rejects two bindings from the same filter to the same widget', async () => {
    const widget = getOpportunityWidget();
    const binding = {
      pageLayoutWidgetId: widget.id,
      fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
    };

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...getLayoutInput(widget),
        filters: [
          {
            ...buildDateFilter(),
            bindings: [
              binding,
              { ...binding, pageLayoutWidgetId: widget.id.toUpperCase() },
            ],
          },
        ],
      },
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect((await reloadLayout())?.filters).toEqual([]);
  });
});
