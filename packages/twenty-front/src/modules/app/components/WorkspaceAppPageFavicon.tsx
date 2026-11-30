import { useTheme } from 'twenty-ui/theme';

import { PageFavicon } from '@/app/components/PageFavicon';
import { useNavigationMenuChatAttention } from '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention';

export const WorkspaceAppPageFavicon = () => {
  const theme = useTheme();
  const { pageChatAttention } = useNavigationMenuChatAttention();
  const attentionDotColor =
    pageChatAttention === 'needs-you'
      ? theme.color.red
      : pageChatAttention === 'unread'
        ? theme.font.color.tertiary
        : undefined;

  return <PageFavicon attentionDotColor={attentionDotColor} />;
};
