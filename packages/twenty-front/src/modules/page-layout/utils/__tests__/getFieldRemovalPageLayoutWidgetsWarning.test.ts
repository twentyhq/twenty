import { getFieldRemovalPageLayoutWidgetsWarning } from '@/page-layout/utils/getFieldRemovalPageLayoutWidgetsWarning';

describe('getFieldRemovalPageLayoutWidgetsWarning', () => {
  it('should not warn when no widget reads the field', () => {
    expect(
      getFieldRemovalPageLayoutWidgetsWarning({
        pageLayoutWidgetsReadingField: [],
      }),
    ).toBeUndefined();
  });

  it('should name the widget that will be hidden', () => {
    expect(
      getFieldRemovalPageLayoutWidgetsWarning({
        pageLayoutWidgetsReadingField: [{ title: 'Tasks' }],
      }),
    ).toBe(
      'This will also hide the widget Tasks, because its visibility rule uses this field.',
    );
  });

  it('should name every widget that will be hidden', () => {
    expect(
      getFieldRemovalPageLayoutWidgetsWarning({
        pageLayoutWidgetsReadingField: [{ title: 'Tasks' }, { title: 'Notes' }],
      }),
    ).toBe(
      'This will also hide these widgets, because their visibility rules use this field: Tasks, Notes.',
    );
  });
});
