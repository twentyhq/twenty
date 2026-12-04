import { ChatFrontComponentPreviewContent } from '@/ai-chat/tool-calls/components/ChatFrontComponentPreviewContent';
import { useAiChatFrontComponentPreview } from '@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview';

type AiChatFrontComponentPreviewProps = {
  draftId: string;
};

export const ChatFrontComponentPreview = ({
  draftId,
}: AiChatFrontComponentPreviewProps) => {
  return <AiChatFrontComponentPreviewLoader key={draftId} draftId={draftId} />;
};

type AiChatFrontComponentPreviewLoaderProps = AiChatFrontComponentPreviewProps;

const AiChatFrontComponentPreviewLoader = ({
  draftId,
}: AiChatFrontComponentPreviewLoaderProps) => {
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
