import { PageLayoutType } from '@/types';

export const getPageLayoutTabPlacement = <
  TTab extends { id: string; position: number; isActive: boolean },
>(
  pageLayout: {
    tabs: TTab[];
    type: PageLayoutType;
    isFirstTabPinned?: boolean;
  },
  tabId: string,
) => {
  const tabs = pageLayout.tabs
    .filter((tab) => tab.isActive)
    .sort((a, b) => a.position - b.position);
  const index = tabs.findIndex((tab) => tab.id === tabId);

  if (index === -1) {
    return undefined;
  }

  const hasOtherTabs = tabs.length > 1;
  const hasPinnedTab =
    hasOtherTabs &&
    pageLayout.type === PageLayoutType.RECORD_PAGE &&
    (pageLayout.isFirstTabPinned ?? true);

  return {
    tab: tabs[index],
    left: index > (hasPinnedTab ? 1 : 0) ? tabs[index - 1] : undefined,
    right: index < tabs.length - 1 ? tabs[index + 1] : undefined,
    isPinned: hasPinnedTab && index === 0,
    hasOtherTabs,
  };
};
