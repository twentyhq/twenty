import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useParams } from 'react-router-dom';
import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatFrontComponentPreview } from '@/ai-chat/tool-calls/components/AiChatFrontComponentPreview';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';

const StyledPreview = styled.div`
  align-self: center;
  box-sizing: border-box;
  max-width: 768px;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[6]};
  width: 100%;
`;

export const FrontComponentPreviewPage = () => {
  const { draftId } = useParams<{ draftId: string }>();
  const { t } = useLingui();

  return (
    <PageCardLayout header={<PageCardHeader title={t`Component preview`} />}>
      <StyledPreview>
        {isDefined(draftId) && isValidUuid(draftId) ? (
          <AiChatFrontComponentPreview draftId={draftId} />
        ) : (
          <span role="alert">{t`Invalid preview link.`}</span>
        )}
      </StyledPreview>
    </PageCardLayout>
  );
};
