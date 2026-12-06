import { ChatFrontComponentPreviewContent } from '@/ai-chat/tool-calls/components/ChatFrontComponentPreviewContent';
import { useAiChatFrontComponentPreview } from '@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview';

type ChatFrontComponentPreviewProps = {
  draftId: string;
};

export const ChatFrontComponentPreview = ({
  draftId,
}: ChatFrontComponentPreviewProps) => {
  return <ChatFrontComponentPreviewLoader key={draftId} draftId={draftId} />;
};

type ChatFrontComponentPreviewLoaderProps = ChatFrontComponentPreviewProps;

const ChatFrontComponentPreviewLoader = ({
  draftId,
}: ChatFrontComponentPreviewLoaderProps) => {
  const {
    preview,
    error,
    isRendered,
    loadPreview,
    reportPreviewError,
    reportPreviewRendered,
  } = useAiChatFrontComponentPreview(draftId);

  return (
    <ChatFrontComponentPreviewContent
      draftId={draftId}
      preview={preview}
      error={error}
      isRendered={isRendered}
      loadPreview={loadPreview}
      reportPreviewError={reportPreviewError}
      reportPreviewRendered={reportPreviewRendered}
    />
  );
};
