import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { ChatLinkChip } from '@/ai-chat/message-content/components/ChatLinkChip';
import { useChatReferenceTarget } from '@/ai-chat/message-content/hooks/useChatReferenceTarget';

type ChatReferenceChipProps = {
  reference: ChatReferenceIdentity & { displayName: string; linkPath?: string };
};

export const ChatReferenceChip = ({ reference }: ChatReferenceChipProps) => {
  const target = useChatReferenceTarget(reference);

  if (!isDefined(target)) {
    return <span>{reference.displayName}</span>;
  }

  return (
    <ChatLinkChip
      label={reference.displayName}
      startElement={target.leftComponent}
      to={target.to}
      onClick={target.onClick}
    />
  );
};
