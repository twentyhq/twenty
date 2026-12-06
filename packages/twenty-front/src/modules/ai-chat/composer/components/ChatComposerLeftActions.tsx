import { type Editor } from '@tiptap/react';

import { ChatAddMenu } from '@/ai-chat/composer/components/ChatAddMenu';
import { ChatAttachFileButton } from '@/ai-chat/composer/components/ChatAttachFileButton';
import { ChatDictationButton } from '@/ai-chat/dictation/components/ChatDictationButton';
import { ChatContextUsageButton } from '@/ai-chat/usage/components/ChatContextUsageButton';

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
      <ChatAddMenu editor={editor} />
      <ChatDictationButton />
      <ChatContextUsageButton />
    </>
  );
};
