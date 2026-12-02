import {
  ViewFilterGroupLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';

import { updatePageLayoutWidgetViewInputSchema } from 'src/engine/metadata-modules/page-layout/tools/schemas/update-page-layout-widget-view-input.schema';

const WIDGET_ID = '20202020-0000-4000-8000-000000000023';
const VIEW_FILTER_ID = '20202020-0000-4000-8000-000000000041';
const VIEW_FILTER_GROUP_ID = '20202020-0000-4000-8000-000000000051';

describe('updatePageLayoutWidgetViewInputSchema', () => {
  it.each([
    { operand: 'IS_NOT_NULL', accepted: false },
    { operand: 'VECTOR_SEARCH', accepted: true },
  ])(
    'advertises supported filter operands: $operand',
    ({ operand, accepted }) => {
      expect(
        updatePageLayoutWidgetViewInputSchema.safeParse({
          widgetId: WIDGET_ID,
          filters: [{ fieldName: 'searchVector', operand, value: 'search' }],
        }).success,
      ).toBe(accepted);
    },
  );

  it('rejects an unknown top-level key and names it in the issue', () => {
    const result = updatePageLayoutWidgetViewInputSchema.safeParse({
      widgetId: WIDGET_ID,
      type: 'LIST',
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues).toEqual([
      expect.objectContaining({ code: 'unrecognized_keys', keys: ['type'] }),
    ]);
  });

  it('accepts filters read back with null optional properties and no value', () => {
    const filters = [
      {
        id: VIEW_FILTER_ID,
        fieldName: 'name',
        operand: ViewFilterOperand.IS_EMPTY,
        subFieldName: null,
        relationTargetFieldName: null,
        filterGroupId: null,
      },
    ];

    const result = updatePageLayoutWidgetViewInputSchema.safeParse({
      widgetId: WIDGET_ID,
      filters,
    });

    expect(result.success).toBe(true);
    expect(result.data?.filters).toEqual(filters);
  });

  it('accepts a filter group read back with a null parentFilterGroupId', () => {
    const filterGroups = [
      {
        id: VIEW_FILTER_GROUP_ID,
        logicalOperator: ViewFilterGroupLogicalOperator.OR,
        parentFilterGroupId: null,
      },
    ];

    const result = updatePageLayoutWidgetViewInputSchema.safeParse({
      widgetId: WIDGET_ID,
      filters: [],
      filterGroups,
    });

    expect(result.success).toBe(true);
    expect(result.data?.filterGroups).toEqual(filterGroups);
  });
  it('keeps isVisible on fields and strips the read-only label and position', () => {
    const result = updatePageLayoutWidgetViewInputSchema.safeParse({
      widgetId: WIDGET_ID,
      fields: [
        { fieldName: 'name', label: 'Name', position: 0, isVisible: true },
        {
          fieldName: 'employees',
          label: 'Employees',
          position: 1,
          isVisible: false,
          size: 120,
        },
      ],
    });

    expect(result.success).toBe(true);
    expect(result.data?.fields).toEqual([
      { fieldName: 'name', isVisible: true },
      { fieldName: 'employees', isVisible: false, size: 120 },
    ]);
  });

  it('accepts a field read back with size 0', () => {
    const result = updatePageLayoutWidgetViewInputSchema.safeParse({
      widgetId: WIDGET_ID,
      fields: [{ fieldName: 'name', isVisible: true, size: 0 }],
    });

    expect(result.success).toBe(true);
    expect(result.data?.fields).toEqual([
      { fieldName: 'name', isVisible: true, size: 0 },
    ]);
  });
});
