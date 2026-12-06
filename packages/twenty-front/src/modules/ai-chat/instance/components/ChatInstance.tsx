import { type ReactNode, useMemo } from 'react';

import { AiChatInstanceContext } from '@/ai-chat/contexts/AiChatInstanceContext';
import { ChatInstanceEffect } from '@/ai-chat/instance/components/ChatInstanceEffect';
import { useIsWorkspaceSetupChat } from '@/ai-chat/hooks/useIsWorkspaceSetupChat';
import { WorkspaceSetupChatKickoffEffect } from '@/onboarding/effect-components/WorkspaceSetupChatKickoffEffect';

type ChatInstanceProps = {
  instanceId: string;
  threadId: string;
  onThreadChange: (threadId: string) => void;
  children: ReactNode;
};

export const ChatInstance = ({
  instanceId,
  threadId,
  onThreadChange,
  children,
}: ChatInstanceProps) => {
  const isWorkspaceSetupChat = useIsWorkspaceSetupChat();
  const aiChatInstance = useMemo(
    () => ({ instanceId, threadId, onThreadChange }),
    [instanceId, threadId, onThreadChange],
  );

  return (
    <AiChatInstanceContext.Provider value={aiChatInstance}>
      <ChatInstanceEffect />
      {isWorkspaceSetupChat && <WorkspaceSetupChatKickoffEffect />}
      {children}
    </AiChatInstanceContext.Provider>
  );
};
