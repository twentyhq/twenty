import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { ViewFilterOperand } from 'twenty-shared/types';

const TEXT_FILTER_GQL_FIELDS = `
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

describe('Page layout text filters', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  it('saves a text filter with its default and a text binding', async () => {
    const widget = fixture.getOpportunityWidget();
    const defaultValue = {
      operand: ViewFilterOperand.CONTAINS,
      value: 'acme',
    };
    const bindings = [
      {
        pageLayoutWidgetId: widget.id,
        fieldMetadataId: fixture.opportunity.textFieldMetadataId,
      },
    ];

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...fixture.getLayoutInput(widget),
        filters: [{ ...fixture.buildTextFilter(), defaultValue, bindings }],
      },
    });

    expect(errors).toBeUndefined();

    const { data } = await findOnePageLayout({
      input: { id: fixture.getLayoutInput().id },
      gqlFields: TEXT_FILTER_GQL_FIELDS,
    });

    expect(data.getPageLayout?.filters).toEqual([
      { type: 'TEXT', defaultValue, bindings },
    ]);
  });

  it('rejects a binding to a field that holds no text', async () => {
    const widget = fixture.getOpportunityWidget();

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...fixture.getLayoutInput(widget),
        filters: [
          {
            ...fixture.buildTextFilter(),
            bindings: [
              {
                pageLayoutWidgetId: widget.id,
                fieldMetadataId: fixture.opportunity.findFieldId('amount'),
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
        'Choose a text, emails, phones, links or full name field.',
    });
  });
});
