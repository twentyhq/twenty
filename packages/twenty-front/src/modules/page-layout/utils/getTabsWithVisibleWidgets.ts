import { type PageLayoutTab } from '@/page-layout/types/PageLayoutTab';
import { type WidgetVisibilityContext } from '@/page-layout/types/WidgetVisibilityContext';
import { filterVisibleWidgets } from '@/page-layout/utils/filterVisibleWidgets';
import { evaluateConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';

type GetTabsWithVisibleWidgetsParams = {
  tabs: PageLayoutTab[];
  isEditMode: boolean;
  context: WidgetVisibilityContext;
  fields?: ExpressionFieldDescriptor[];
};

export const getTabsWithVisibleWidgets = ({
  tabs,
  isEditMode,
  context,
  fields,
}: GetTabsWithVisibleWidgetsParams): PageLayoutTab[] => {
  const activeTabs = tabs.filter((tab) => tab.isActive);

  if (isEditMode) {
    return activeTabs;
  }

  const tabsAllowedByTheirRule = activeTabs.filter((tab) =>
    evaluateConditionalEvaluationNode({
      node: tab.conditionalAvailability,
      context,
      fields,
    }),
  );

  const tabsWithFilteredWidgets = tabsAllowedByTheirRule.map((tab) => ({
    ...tab,
    widgets: filterVisibleWidgets({ widgets: tab.widgets, context, fields }),
  }));

  const tabsWithVisibleWidgets = tabsWithFilteredWidgets.filter(
    (tab) => tab.widgets.length > 0,
  );

  if (tabsWithVisibleWidgets.length === 0 && activeTabs.length > 0) {
    return tabsWithFilteredWidgets.slice(0, 1);
  }

  return tabsWithVisibleWidgets;
};
