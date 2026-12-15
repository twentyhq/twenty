import { parseTabRouteHash } from '@/ui/layout/tab-list/utils/parseTabRouteHash';

export const isSettingsAdminHashOnDisabledTab = ({
  hash,
  tabs,
}: {
  hash: string;
  tabs: { id: string; disabled: boolean }[];
}) => {
  const { tabId } = parseTabRouteHash(hash);

  return tabs.some((tab) => tab.id === tabId && tab.disabled);
};
