import { type PageLayoutWidgetViewReference } from 'src/engine/metadata-modules/page-layout-access/types/page-layout-widget-view-reference.type';
import { getWidgetViewReferences } from 'src/engine/metadata-modules/page-layout-access/utils/get-widget-view-references.util';

type PageLayoutTabReferences = {
  pageLayoutTabIds: string[];
  pageLayoutWidgetIds: string[];
  viewReferences: PageLayoutWidgetViewReference[];
};

export const getPageLayoutTabsReferences = (
  tabs: {
    id: string;
    widgets: {
      id: string;
      pageLayoutTabId: string;
      configuration?: object | null;
    }[];
  }[],
): PageLayoutTabReferences => {
  const widgets = tabs.flatMap((tab) => tab.widgets);

  return {
    pageLayoutTabIds: [
      ...tabs.map(({ id }) => id),
      ...widgets.map(({ pageLayoutTabId }) => pageLayoutTabId),
    ],
    pageLayoutWidgetIds: widgets.map(({ id }) => id),
    viewReferences: getWidgetViewReferences(widgets),
  };
};
