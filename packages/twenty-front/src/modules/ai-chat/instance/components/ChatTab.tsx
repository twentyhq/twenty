import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { styled } from '@linaria/react';
import { type DragEvent, useState } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { DropZone } from '@/activities/files/components/DropZone';
import { ChatEditorSection } from '@/ai-chat/composer/components/ChatEditorSection';
import { ChatNewThreadRecipientBar } from '@/ai-chat/composer/components/ChatNewThreadRecipientBar';
import { useAiChatFileUpload } from '@/ai-chat/composer/hooks/useAiChatFileUpload';

import { ChatTabMessageList } from '@/ai-chat/messages/components/ChatTabMessageList';

const StyledContainer = styled.div<{ isDraggingFile: boolean }>`
  background: ${themeCssVariables.background.primary};
  display: flex;
  flex-direction: column;
  height: ${({ isDraggingFile }) =>
    isDraggingFile ? `calc(100% - 24px)` : '100%'};
  padding: ${({ isDraggingFile }) =>
    isDraggingFile ? themeCssVariables.spacing[3] : '0'};
`;

export const ChatTab = () => {
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const { threadId } = useAiChatInstanceOrThrow();

  const { uploadFiles } = useAiChatFileUpload();

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }

    setIsDraggingFile(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFile(false);
  };

  return (
    <StyledContainer
      isDraggingFile={isDraggingFile}
      onDragEnter={() => setIsDraggingFile(true)}
      onDragLeave={handleDragLeave}
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      {isDraggingFile && (
        <DropZone
          setIsDraggingFile={setIsDraggingFile}
          onUploadFiles={(files) => uploadFiles({ files, threadId })}
        />
      )}
      {!isDraggingFile && (
        <>
          <ChatNewThreadRecipientBar />
          <ChatTabMessageList />
          <ChatEditorSection key={threadId} />
        </>
      )}
    </StyledContainer>
  );
};
