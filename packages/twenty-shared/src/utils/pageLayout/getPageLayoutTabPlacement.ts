import { PageLayoutType } from '@/types';
import { getIsFirstTabPinned } from '@/utils/pageLayout/getIsFirstTabPinned';
import { isDefined } from '@/utils/validation/isDefined';

export const getPageLayoutTabPlacement = <
  TTab extends { id: string; position: number; isActive: boolean },
>({
  pageLayout,
  tabId,
}: {
  pageLayout: {
    tabs?: TTab[] | null;
    type: PageLayoutType;
    isFirstTabPinned?: boolean;
  };
  tabId: string;
}) => {
  const tabs = (pageLayout.tabs ?? [])
    .filter((tab) => tab.isActive)
    .sort((a, b) => a.position - b.position);
  const index = tabs.findIndex((tab) => tab.id === tabId);
  const tab = tabs[index];

  if (!isDefined(tab)) {
    return undefined;
  }

  const hasOtherTabs = tabs.length > 1;
  const hasPinnedTab =
    hasOtherTabs &&
    pageLayout.type === PageLayoutType.RECORD_PAGE &&
    getIsFirstTabPinned(pageLayout);

  return {
    tab,
    left: index > (hasPinnedTab ? 1 : 0) ? tabs[index - 1] : undefined,
    right: index < tabs.length - 1 ? tabs[index + 1] : undefined,
    isPinned: hasPinnedTab && index === 0,
    hasOtherTabs,
  };
};
