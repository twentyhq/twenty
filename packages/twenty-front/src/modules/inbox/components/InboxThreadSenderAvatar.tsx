import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { AiChatAssistantAvatar } from '@/ai-chat/components/AiChatAssistantAvatar';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type InboxThreadSenderAvatarProps = {
  senderWorkspaceMemberId: string | null | undefined;
};

export const InboxThreadSenderAvatar = ({
  senderWorkspaceMemberId,
}: InboxThreadSenderAvatarProps) => {
  const { t } = useLingui();
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  if (!isDefined(senderWorkspaceMemberId)) {
    return <AiChatAssistantAvatar size={14} />;
  }

  const sender = currentWorkspaceMembers.find(
    ({ id }) => id === senderWorkspaceMemberId,
  );
  const senderName = isDefined(sender)
    ? getWorkspaceMemberNameOrEmail(sender)
    : t`Former member`;

  return (
    <AvatarOrIcon
      name={senderName}
      colorSeed={senderWorkspaceMemberId}
      shape="circle"
      src={getAbsoluteImageUrl(sender?.avatarUrl ?? undefined)}
    />
  );
};
