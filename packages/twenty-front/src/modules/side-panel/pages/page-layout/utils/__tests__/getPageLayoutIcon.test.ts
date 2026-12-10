import { getPageLayoutIcon } from '@/side-panel/pages/page-layout/utils/getPageLayoutIcon';
import { SidePanelPages } from 'twenty-shared/types';
import {
  IconAppWindow,
  IconCalendarEvent,
  IconChartPie,
  IconFrame,
  IconLayoutDashboard,
  IconListDetails,
  IconListSearch,
  IconPerspective,
  IconPlus,
  IconTable,
} from 'twenty-ui/icon';

describe('getPageLayoutIcon', () => {
  it.each([
    [SidePanelPages.PageLayoutDashboardWidgetTypeSelect, IconAppWindow],
    [SidePanelPages.DashboardChartSettings, IconChartPie],
    [SidePanelPages.DashboardIframeSettings, IconFrame],
    [SidePanelPages.PageLayoutTabSettings, IconPerspective],
    [SidePanelPages.PageLayoutWidgetSettings, IconLayoutDashboard],
    [SidePanelPages.RecordPageFieldsSettings, IconListDetails],
    [SidePanelPages.RecordPageFieldSettings, IconListSearch],
    [SidePanelPages.DashboardRecordTableSettings, IconTable],
    [SidePanelPages.PageLayoutRecordPageWidgetTypeSelect, IconPlus],
    [SidePanelPages.DashboardDateFilterSettings, IconCalendarEvent],
  ] as const)('returns the expected icon for %s', (page, expectedIcon) => {
    expect(getPageLayoutIcon(page)).toBe(expectedIcon);
  });
});
