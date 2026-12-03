import { ViewType } from '@/types';
import { isRecordTableWidgetViewType } from '@/utils/views/isRecordTableWidgetViewType';

describe('isRecordTableWidgetViewType', () => {
  it.each([
    ViewType.TABLE_WIDGET,
    ViewType.KANBAN_WIDGET,
    ViewType.LIST_WIDGET,
    ViewType.CALENDAR_WIDGET,
  ])('should accept %s for an embedded record table view', (viewType) => {
    expect(isRecordTableWidgetViewType(viewType)).toBe(true);
  });

  it.each([
    ViewType.FIELDS_WIDGET,
    ViewType.TABLE,
    ViewType.KANBAN,
    ViewType.LIST,
    ViewType.CALENDAR,
    ViewType.INBOX,
  ])('should reject %s for an embedded record table view', (viewType) => {
    expect(isRecordTableWidgetViewType(viewType)).toBe(false);
  });
});
