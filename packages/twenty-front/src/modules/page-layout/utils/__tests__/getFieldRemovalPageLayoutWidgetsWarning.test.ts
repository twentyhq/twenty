import { getFieldRemovalPageLayoutWidgetsWarning } from '@/page-layout/utils/getFieldRemovalPageLayoutWidgetsWarning';

describe('getFieldRemovalPageLayoutWidgetsWarning', () => {
  it('should not warn when no widget reads the field', () => {
    expect(
      getFieldRemovalPageLayoutWidgetsWarning({
        pageLayoutWidgetsReadingField: [],
        arePageLayoutWidgetsLoaded: true,
      }),
    ).toBeUndefined();
  });

  it('should name the widget that will be hidden', () => {
    expect(
      getFieldRemovalPageLayoutWidgetsWarning({
        pageLayoutWidgetsReadingField: [{ title: 'Tasks' }],
        arePageLayoutWidgetsLoaded: true,
      }),
    ).toBe(
      'This will also hide the widget Tasks, because its visibility rule uses this field.',
    );
  });

  it('should name every widget that will be hidden', () => {
    expect(
      getFieldRemovalPageLayoutWidgetsWarning({
        pageLayoutWidgetsReadingField: [{ title: 'Tasks' }, { title: 'Notes' }],
        arePageLayoutWidgetsLoaded: true,
      }),
    ).toBe(
      'This will also hide these widgets, because their visibility rules use this field: Tasks, Notes.',
    );
  });

  it('should warn that widgets could not be checked when they are not loaded', () => {
    expect(
      getFieldRemovalPageLayoutWidgetsWarning({
        pageLayoutWidgetsReadingField: [],
        arePageLayoutWidgetsLoaded: false,
      }),
    ).toBe(
      "We couldn't check which widgets use this field. This may also hide them.",
    );
  });
});
