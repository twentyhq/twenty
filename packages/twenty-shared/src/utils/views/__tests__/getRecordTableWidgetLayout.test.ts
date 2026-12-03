import { ViewType } from '@/types';
import { getRecordTableWidgetLayout } from '@/utils/views/getRecordTableWidgetLayout';

describe('getRecordTableWidgetLayout', () => {
  it.each([
    [ViewType.TABLE_WIDGET, ViewType.TABLE],
    [ViewType.KANBAN_WIDGET, ViewType.KANBAN],
    [ViewType.LIST_WIDGET, ViewType.LIST],
    [ViewType.CALENDAR_WIDGET, ViewType.CALENDAR],
  ])('should reduce %s to the %s layout', (viewType, expectedLayout) => {
    expect(getRecordTableWidgetLayout(viewType)).toBe(expectedLayout);
  });

  it.each([
    [ViewType.LIST, ViewType.LIST],
    [ViewType.KANBAN, ViewType.KANBAN],
  ])('should keep the %s layout of a non-widget view', (viewType, expected) => {
    expect(getRecordTableWidgetLayout(viewType)).toBe(expected);
  });

  it.each([ViewType.FIELDS_WIDGET, ViewType.INBOX, undefined, null])(
    'should fall back to the table layout for %s',
    (viewType) => {
      expect(getRecordTableWidgetLayout(viewType)).toBe(ViewType.TABLE);
    },
  );
});
