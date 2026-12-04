import { AiChatSurfaceContext } from '@/ai-chat/contexts/AiChatSurfaceContext';
import { ChatInstance } from '@/ai-chat/instance/components/ChatInstance';
import { ChatTab } from '@/ai-chat/instance/components/ChatTab';
import { type AiChatSurface } from '@/ai-chat/types/AiChatSurface';

type AiChatSurfaceViewProps = {
  surface: AiChatSurface;
  instanceId: string;
  threadId: string;
  onThreadChange: (threadId: string) => void;
};

export const ChatSurfaceView = ({
  surface,
  instanceId,
  threadId,
  onThreadChange,
}: AiChatSurfaceViewProps) => (
  <AiChatSurfaceContext.Provider value={surface}>
    <ChatInstance
      instanceId={instanceId}
      threadId={threadId}
      onThreadChange={onThreadChange}
    >
      <ChatTab />
    </ChatInstance>
  </AiChatSurfaceContext.Provider>
);
