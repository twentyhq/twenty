import { type PageLayoutSidePanelPage } from '@/side-panel/pages/page-layout/types/PageLayoutSidePanelPage';
import { SidePanelPages } from 'twenty-shared/types';
import { assertUnreachable } from 'twenty-shared/utils';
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

export const getPageLayoutIcon = (page: PageLayoutSidePanelPage) => {
  switch (page) {
    case SidePanelPages.PageLayoutDashboardWidgetTypeSelect:
      return IconAppWindow;
    case SidePanelPages.DashboardDateFilterSettings:
      return IconCalendarEvent;
    case SidePanelPages.DashboardChartSettings:
      return IconChartPie;
    case SidePanelPages.DashboardIframeSettings:
      return IconFrame;
    case SidePanelPages.PageLayoutTabSettings:
      return IconPerspective;
    case SidePanelPages.PageLayoutWidgetSettings:
      return IconLayoutDashboard;
    case SidePanelPages.RecordPageFieldsSettings:
      return IconListDetails;
    case SidePanelPages.RecordPageFieldSettings:
      return IconListSearch;
    case SidePanelPages.DashboardRecordTableSettings:
      return IconTable;
    case SidePanelPages.PageLayoutRecordPageWidgetTypeSelect:
      return IconPlus;
    default:
      assertUnreachable(page);
  }
};
