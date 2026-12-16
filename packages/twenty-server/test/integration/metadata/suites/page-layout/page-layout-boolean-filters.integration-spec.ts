import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { ViewFilterOperand } from 'twenty-shared/types';

const BOOLEAN_FILTER_GQL_FIELDS = `
  filters {
    type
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

describe('Page layout boolean filters', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  it('saves a boolean filter with its default and a boolean binding', async () => {
    const widget = fixture.getCompanyWidget();
    const defaultValue = { operand: ViewFilterOperand.IS, value: 'true' };
    const bindings = [
      {
        pageLayoutWidgetId: widget.id,
        fieldMetadataId: fixture.company.findFieldId('visaSponsorship'),
      },
    ];

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...fixture.getLayoutInput(widget),
        filters: [{ ...fixture.buildBooleanFilter(), defaultValue, bindings }],
      },
    });

    expect(errors).toBeUndefined();

    const { data } = await findOnePageLayout({
      input: { id: fixture.getLayoutInput().id },
      gqlFields: BOOLEAN_FILTER_GQL_FIELDS,
    });

    expect(data.getPageLayout?.filters).toEqual([
      { type: 'BOOLEAN', defaultValue, bindings },
    ]);
  });

  it('rejects a binding to a field that is not true/false', async () => {
    const widget = fixture.getCompanyWidget();

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...fixture.getLayoutInput(widget),
        filters: [
          {
            ...fixture.buildBooleanFilter(),
            bindings: [
              {
                pageLayoutWidgetId: widget.id,
                fieldMetadataId: fixture.company.textFieldMetadataId,
              },
            ],
          },
        ],
      },
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions).toMatchObject({
      code: 'BAD_USER_INPUT',
      userFriendlyMessage: 'Choose a true/false field.',
    });
  });
});
