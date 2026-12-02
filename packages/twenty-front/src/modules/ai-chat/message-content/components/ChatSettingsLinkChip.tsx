import { isNonEmptyString } from '@sniptt/guards';
import { AppPath } from 'twenty-shared/types';
import { IconSettings } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

import { ChatLinkChip } from '@/ai-chat/message-content/components/ChatLinkChip';
import { useOpenSettingsPage } from '@/ai-chat/message-content/hooks/useOpenSettingsPage';
import { useSettingsNavigationItems } from '@/settings/hooks/useSettingsNavigationItems';

type ChatSettingsLinkChipProps = {
  path: string;
  label: string;
};

export const ChatSettingsLinkChip = ({
  path,
  label,
}: ChatSettingsLinkChipProps) => {
  const theme = useTheme();
  const { openSettingsPage } = useOpenSettingsPage();

  const settingsNavigationItems = useSettingsNavigationItems().flatMap(
    (section) =>
      section.items.flatMap((item) => [item, ...(item.subItems ?? [])]),
  );
  const [settingsSubPath] = path
    .replace(`/${AppPath.Settings}/`, '')
    .split(/[?#]/);
  const matchingNavigationItem = settingsNavigationItems
    .filter(
      (item) =>
        isNonEmptyString(item.path) &&
        (settingsSubPath === item.path ||
          settingsSubPath.startsWith(`${item.path}/`)),
    )
    .sort(
      (first, second) => (second.path?.length ?? 0) - (first.path?.length ?? 0),
    )
    .at(0);
  const PageIcon = matchingNavigationItem?.Icon ?? IconSettings;

  return (
    <ChatLinkChip
      label={label}
      startElement={
        <PageIcon size={theme.icon.size.sm} stroke={theme.icon.stroke.sm} />
      }
      to={path}
      onClick={() => openSettingsPage(path)}
    />
  );
};
