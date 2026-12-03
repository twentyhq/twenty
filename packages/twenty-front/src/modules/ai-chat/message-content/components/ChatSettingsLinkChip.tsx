import { IconSettings } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

import { ChatLinkChip } from '@/ai-chat/message-content/components/ChatLinkChip';
import { useOpenSettingsPage } from '@/ai-chat/message-content/hooks/useOpenSettingsPage';
import { getSettingsNavigationItemForPath } from '@/ai-chat/message-content/utils/getSettingsNavigationItemForPath';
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
  const settingsNavigationSections = useSettingsNavigationItems();

  const matchingNavigationItem = getSettingsNavigationItemForPath({
    path,
    settingsNavigationSections,
  });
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
