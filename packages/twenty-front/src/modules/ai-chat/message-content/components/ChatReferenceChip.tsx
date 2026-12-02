import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { ChatLinkChip } from '@/ai-chat/message-content/components/ChatLinkChip';
import { ChatReferenceNavigationEnabledContext } from '@/ai-chat/message-content/contexts/ChatReferenceNavigationEnabledContext';
import { useChatReferenceTarget } from '@/ai-chat/message-content/hooks/useChatReferenceTarget';

type ChatReferenceChipProps = {
  reference: ChatReferenceIdentity & { displayName: string; linkPath?: string };
};

export const ChatReferenceChip = ({ reference }: ChatReferenceChipProps) => {
  const isNavigationEnabled = useContext(ChatReferenceNavigationEnabledContext);
  const target = useChatReferenceTarget(reference);

  if (!isDefined(target)) {
    return isDefined(reference.linkPath) && isNavigationEnabled ? (
      <Link className="markdown-link" to={reference.linkPath}>
        {reference.displayName}
      </Link>
    ) : (
      <span>{reference.displayName}</span>
    );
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
