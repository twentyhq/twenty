import { isDefined } from 'twenty-shared/utils';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { getInboxThreadSender } from '@/inbox/utils/getInboxThreadSender';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type InboxThreadSenderAvatarProps = {
  senderWorkspaceMemberId: string | null | undefined;
};

export const InboxThreadSenderAvatar = ({
  senderWorkspaceMemberId,
}: InboxThreadSenderAvatarProps) => {
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  if (!isDefined(senderWorkspaceMemberId)) {
    return <AiChatAssistantAvatar size={14} />;
  }

  const { sender, senderName } = getInboxThreadSender({
    workspaceMembers: currentWorkspaceMembers,
    senderWorkspaceMemberId,
  });

  return (
    <AvatarOrIcon
      name={senderName}
      colorSeed={senderWorkspaceMemberId}
      shape="circle"
      src={getAbsoluteImageUrl(sender?.avatarUrl ?? undefined)}
    />
  );
};
