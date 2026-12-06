import { AgentFrontComponentPreviewContent } from '@/ai-chat/tool-calls/components/AgentFrontComponentPreviewContent';
import { useAiChatFrontComponentPreview } from '@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview';

type AgentFrontComponentPreviewProps = {
  draftId: string;
};

export const AgentFrontComponentPreview = ({
  draftId,
}: AgentFrontComponentPreviewProps) => {
  return <AgentFrontComponentPreviewLoader key={draftId} draftId={draftId} />;
};

type AgentFrontComponentPreviewLoaderProps = AgentFrontComponentPreviewProps;

const AgentFrontComponentPreviewLoader = ({
  draftId,
}: AgentFrontComponentPreviewLoaderProps) => {
  const {
    preview,
    error,
    isRendered,
    loadPreview,
    reportPreviewError,
    reportPreviewRendered,
  } = useAiChatFrontComponentPreview(draftId);

  return (
    <AgentFrontComponentPreviewContent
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
