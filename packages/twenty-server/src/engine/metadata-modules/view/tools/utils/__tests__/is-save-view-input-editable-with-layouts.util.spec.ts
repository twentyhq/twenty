import {
  ViewFilterOperand,
  ViewSortDirection,
  ViewType,
} from 'twenty-shared/types';

import { type SaveViewInput } from 'src/engine/metadata-modules/view/tools/schemas/save-view-input.schema';
import { isSaveViewInputEditableWithLayouts } from 'src/engine/metadata-modules/view/tools/utils/is-save-view-input-editable-with-layouts.util';

const VIEW_ID = '20202020-0000-4000-8000-000000000001';

const CURRENT_VIEW = {
  id: VIEW_ID,
  objectName: 'company',
  name: 'Companies',
  icon: 'IconBuilding',
  type: ViewType.TABLE_WIDGET,
  isPrivate: false,
  mainGroupByFieldName: undefined,
  kanbanAggregateOperation: undefined,
  kanbanAggregateOperationFieldName: undefined,
  calendarLayout: undefined,
  calendarFieldName: undefined,
  calendarEndFieldName: undefined,
  fields: [
    {
      fieldName: 'name',
      relationTargetFieldName: undefined,
      relationScope: undefined,
      isVisible: true,
      size: 150,
      aggregateOperation: undefined,
      label: 'Company',
    },
  ],
  filterGroups: [],
  filters: [],
  sorts: [],
};

const isEditable = (input: SaveViewInput) =>
  isSaveViewInputEditableWithLayouts({ input, currentView: CURRENT_VIEW });

describe('isSaveViewInputEditableWithLayouts', () => {
  it('should accept what upsertViewWidget can change', () => {
    expect(
      isEditable({
        id: VIEW_ID,
        type: ViewType.LIST_WIDGET,
        fields: [{ fieldName: 'name', isVisible: true, size: 200 }],
        filters: [
          {
            fieldName: 'name',
            operand: ViewFilterOperand.CONTAINS,
            value: 'Acme',
          },
        ],
        sorts: [{ fieldName: 'name', direction: ViewSortDirection.ASC }],
        name: undefined,
      }),
    ).toBe(true);
  });

  it('should accept the current view sent back with a layout change', () => {
    expect(
      isEditable({
        ...CURRENT_VIEW,
        type: ViewType.KANBAN_WIDGET,
        fields: [{ ...CURRENT_VIEW.fields[0], size: 300 }],
      }),
    ).toBe(true);
  });

  it.each<[string, SaveViewInput]>([
    ['a view name', { name: 'Renamed' }],
    ['kanban groups', { groups: [] }],
    ['a column label', { fields: [{ fieldName: 'name', label: 'Account' }] }],
    [
      'a label on a new column',
      { fields: [{ fieldName: 'domainName', label: 'Domain' }] },
    ],
    [
      'a related-records column',
      { fields: [{ fieldName: 'people', isCanonical: false }] },
    ],
    [
      'a sort on a sub-field',
      {
        sorts: [
          {
            fieldName: 'address',
            subFieldName: 'addressCity',
            direction: ViewSortDirection.ASC,
          },
        ],
      },
    ],
  ])('should refuse %s', (_description, change) => {
    expect(isEditable({ id: VIEW_ID, ...change })).toBe(false);
  });
});
