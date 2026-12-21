import { findOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/find-one-page-layout.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { ViewFilterOperand } from 'twenty-shared/types';

const NUMBER_FILTER_GQL_FIELDS = `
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

describe('Page layout number filters', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  it('saves a number filter with its default and a currency binding', async () => {
    const widget = fixture.getOpportunityWidget();
    const defaultValue = {
      operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
      value: '10000',
    };
    const bindings = [
      {
        pageLayoutWidgetId: widget.id,
        fieldMetadataId: fixture.opportunity.findFieldId('amount'),
      },
    ];

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...fixture.getLayoutInput(widget),
        filters: [{ ...fixture.buildNumberFilter(), defaultValue, bindings }],
      },
    });

    expect(errors).toBeUndefined();

    const { data } = await findOnePageLayout({
      input: { id: fixture.getLayoutInput().id },
      gqlFields: NUMBER_FILTER_GQL_FIELDS,
    });

    expect(data.getPageLayout?.filters).toEqual([
      { type: 'NUMBER', defaultValue, bindings },
    ]);
  });

  it('rejects a binding to a field that holds no number', async () => {
    const widget = fixture.getOpportunityWidget();

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...fixture.getLayoutInput(widget),
        filters: [
          {
            ...fixture.buildNumberFilter(),
            bindings: [
              {
                pageLayoutWidgetId: widget.id,
                fieldMetadataId: fixture.opportunity.textFieldMetadataId,
              },
            ],
          },
        ],
      },
      expectToFail: true,
    });

    expect(errors?.[0]?.extensions).toMatchObject({
      code: 'BAD_USER_INPUT',
      userFriendlyMessage: 'Choose a number, currency or rating field.',
    });
  });
});
