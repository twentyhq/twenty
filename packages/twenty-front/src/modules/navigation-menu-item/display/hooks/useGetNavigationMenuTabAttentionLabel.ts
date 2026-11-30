import { useLingui } from '@lingui/react/macro';

import { type InboxChatAttention } from '@/inbox/types/InboxChatAttention';

export const useGetNavigationMenuTabAttentionLabel = () => {
  const { t } = useLingui();

  return ({
    tabName,
    attention,
  }: {
    tabName: string;
    attention: InboxChatAttention | null;
  }) => {
    switch (attention) {
      case 'needs-you':
        return t`${tabName}, needs your attention`;
      case 'unread':
        return t`${tabName}, unread`;
      default:
        return tabName;
    }
  };
};
