import { useTheme } from 'twenty-ui/theme';

import { PageFavicon } from '@/app/components/PageFavicon';
import { useNavigationMenuChatAttention } from '@/navigation-menu-item/display/hooks/useNavigationMenuChatAttention';

export const WorkspaceAppPageFavicon = () => {
  const theme = useTheme();
  const { pageChatAttention } = useNavigationMenuChatAttention();
  return (
    <PageFavicon
      attentionDotColor={
        pageChatAttention === 'needs-you' ? theme.color.red : undefined
      }
    />
  );
};
