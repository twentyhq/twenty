export const getWidgetViewLayoutSettingsItemIds = ({
  isCalendarLayout,
  hasGroupBy,
}: {
  isCalendarLayout: boolean;
  hasGroupBy: boolean;
}) => [
  ...(isCalendarLayout
    ? ['record-table-calendar-field', 'record-table-calendar-layout']
    : ['record-table-group-by']),
  ...(!isCalendarLayout && hasGroupBy
    ? ['record-table-hide-empty-groups']
    : []),
];
