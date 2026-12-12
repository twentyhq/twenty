import { ViewType } from 'twenty-shared/types';

import { isSaveViewInputEditableWithLayouts } from 'src/engine/metadata-modules/view/tools/utils/is-save-view-input-editable-with-layouts.util';

const VIEW_ID = '20202020-0000-4000-8000-000000000001';

describe('isSaveViewInputEditableWithLayouts', () => {
  it('should accept what upsertViewWidget can change', () => {
    expect(
      isSaveViewInputEditableWithLayouts({
        id: VIEW_ID,
        type: ViewType.TABLE_WIDGET,
        fields: [{ fieldName: 'name', isVisible: true, size: 200 }],
        filters: [{ fieldName: 'name', operand: 'CONTAINS', value: 'Acme' }],
        sorts: [{ fieldName: 'name', direction: 'ASC' }],
        name: undefined,
      } as Parameters<typeof isSaveViewInputEditableWithLayouts>[0]),
    ).toBe(true);
  });

  it.each([
    ['a view name', { name: 'Renamed' }],
    ['kanban groups', { groups: [] }],
    ['a column label', { fields: [{ fieldName: 'name', label: 'Company' }] }],
    [
      'a related-records column',
      { fields: [{ fieldName: 'people', isCanonical: false }] },
    ],
    [
      'a sort on a sub-field',
      { sorts: [{ fieldName: 'address', subFieldName: 'addressCity' }] },
    ],
  ])('should refuse %s', (_description, change) => {
    expect(
      isSaveViewInputEditableWithLayouts({
        id: VIEW_ID,
        ...change,
      } as Parameters<typeof isSaveViewInputEditableWithLayouts>[0]),
    ).toBe(false);
  });
});
