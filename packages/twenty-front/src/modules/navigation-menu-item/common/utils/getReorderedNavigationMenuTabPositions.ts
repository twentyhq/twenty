import { isDefined } from 'twenty-shared/utils';

import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const getReorderedNavigationMenuTabPositions = ({
  tabs,
  tabId,
  beforeTabId,
}: {
  tabs: Pick<NavigationMenuItem, 'id' | 'position'>[];
  tabId: string;
  beforeTabId: string | null;
}): Map<string, number> => {
  const movedTab = tabs.find((tab) => tab.id === tabId);

  if (!isDefined(movedTab) || beforeTabId === tabId) {
    return new Map();
  }

  const reorderedTabs = tabs.filter((tab) => tab.id !== tabId);
  const beforeTabIndex = reorderedTabs.findIndex(
    (tab) => tab.id === beforeTabId,
  );

  reorderedTabs.splice(
    beforeTabIndex === -1 ? reorderedTabs.length : beforeTabIndex,
    0,
    movedTab,
  );

  return new Map(
    reorderedTabs.map((tab, index) => [tab.id, tabs[index].position]),
  );
};
