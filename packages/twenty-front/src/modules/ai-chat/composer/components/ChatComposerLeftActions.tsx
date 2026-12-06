import { type Editor } from '@tiptap/react';

import { AgentAddMenu } from '@/ai-chat/composer/components/AgentAddMenu';
import { ChatAttachFileButton } from '@/ai-chat/composer/components/ChatAttachFileButton';
import { ChatDictationButton } from '@/ai-chat/dictation/components/ChatDictationButton';
import { AiContextUsageButton } from '@/ai-chat/usage/components/AiContextUsageButton';

type ChatComposerLeftActionsProps = {
  editor: Editor | null;
  isDirectMessage: boolean;
};

export const ChatComposerLeftActions = ({
  editor,
  isDirectMessage,
}: ChatComposerLeftActionsProps) => {
  if (isDirectMessage) {
    return <ChatAttachFileButton editor={editor} />;
  }

  return (
    <>
      <AgentAddMenu editor={editor} />
      <ChatDictationButton />
      <AiContextUsageButton />
    </>
  );
};
