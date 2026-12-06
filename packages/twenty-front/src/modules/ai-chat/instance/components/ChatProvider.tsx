import { type ReactNode, Suspense } from 'react';

import { ChatThreadStreamsEffect } from '@/ai-chat/instance/components/ChatThreadStreamsEffect';
import { ChatThreadParticipantsSyncEffect } from '@/ai-chat/instance/components/ChatThreadParticipantsSyncEffect';
import { AiChatIsRuntimeMountedContext } from '@/ai-chat/contexts/AiChatIsRuntimeMountedContext';

type ChatProviderProps = {
  children: ReactNode;
};

export const ChatProvider = ({ children }: ChatProviderProps) => (
  <Suspense fallback={null}>
    <ChatThreadParticipantsSyncEffect />
    <ChatThreadStreamsEffect />
    <AiChatIsRuntimeMountedContext.Provider value={true}>
      {children}
    </AiChatIsRuntimeMountedContext.Provider>
  </Suspense>
);
