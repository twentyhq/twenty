import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { SESSION_COOKIE_OPT_IN_HEADER_NAME } from 'twenty-shared/constants';
import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatFrontComponentPreviewContent } from '@/ai-chat/tool-calls/components/AiChatFrontComponentPreviewContent';
import { useAiChatFrontComponentPreview } from '@/ai-chat/tool-calls/hooks/useAiChatFrontComponentPreview';
import { useRefreshFrontComponents } from '@/ai-chat/tool-calls/hooks/useRefreshFrontComponents';
import { REST_API_BASE_URL } from '@/apollo/constants/RestApiBaseUrl';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';

const StyledReview = styled.div`
  align-self: center;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  max-width: 768px;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[6]};
  width: 100%;

  pre {
    overflow-x: auto;
  }
`;

const notifyPreviewReady = (element: HTMLDivElement | null) => {
  if (isDefined(element)) {
    window.parent.postMessage('twenty-component-preview-ready', '*');
  }
};

export const FrontComponentReviewPage = () => {
  const { draftId } = useParams<{ draftId: string }>();
  const { t } = useLingui();

  return isDefined(draftId) && isValidUuid(draftId) ? (
    <FrontComponentReview key={draftId} draftId={draftId} />
  ) : (
    <span role="alert">{t`Invalid preview link.`}</span>
  );
};

type FrontComponentReviewProps = { draftId: string };

const FrontComponentReview = ({ draftId }: FrontComponentReviewProps) => {
  const { t } = useLingui();
  const previewState = useAiChatFrontComponentPreview(draftId);
  const { preview, isRendered, error } = previewState;
  const { refreshFrontComponents } = useRefreshFrontComponents();
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>(
    'idle',
  );
  const checksum = preview?.mcpReviewChecksum;
  const showApproval =
    isDefined(checksum) &&
    preview?.isCurrent === true &&
    !isDefined(preview.publishedComponentId) &&
    status !== 'saved';
  const canSave =
    showApproval && isRendered && !isDefined(error) && status !== 'saving';

  const save = async () => {
    if (!canSave) {
      return;
    }

    setStatus('saving');
    try {
      const response = await fetch(
        `${REST_API_BASE_URL}/ai-front-components/drafts/${draftId}/publish`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            [SESSION_COOKIE_OPT_IN_HEADER_NAME]: '1',
          },
          body: JSON.stringify({ checksum }),
        },
      );

      if (!response.ok) {
        setStatus('failed');
        return;
      }

      setStatus('saved');
      await refreshFrontComponents();
    } catch {
      setStatus('failed');
    }
  };

  const content = (
    <AiChatFrontComponentPreviewContent
      draftId={draftId}
      preview={preview}
      isRendered={isRendered}
      error={error}
      loadPreview={previewState.loadPreview}
      reportPreviewError={previewState.reportPreviewError}
      reportPreviewRendered={previewState.reportPreviewRendered}
    />
  );

  if (window.self !== window.top) {
    return (
      <StyledReview ref={isDefined(checksum) ? notifyPreviewReady : undefined}>
        {content}
      </StyledReview>
    );
  }

  return (
    <PageCardLayout
      header={<PageCardHeader title={preview?.name ?? t`Review component`} />}
    >
      <StyledReview>
        {content}
        {isDefined(preview?.source) && (
          <details>
            <summary>{t`View source code`}</summary>
            <pre>{preview.source}</pre>
          </details>
        )}
        {status === 'saved' && (
          <span role="status">{t`Saved to Workspace app`}</span>
        )}
        {status === 'failed' && (
          <span role="alert">{t`Could not save this revision. Open the latest preview and try again.`}</span>
        )}
        {showApproval && (
          <>
            <span>{t`Only save code you trust. Once placed, this component runs with Workspace app permissions and can send data to external services. Saving does not place it on a page.`}</span>
            <div>
              <Button
                variant="solid"
                color="accent"
                disabled={!canSave}
                loading={status === 'saving'}
                onClick={save}
              >
                {t`Approve and save`}
              </Button>
            </div>
          </>
        )}
      </StyledReview>
    </PageCardLayout>
  );
};
