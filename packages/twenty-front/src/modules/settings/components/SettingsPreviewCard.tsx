import { styled } from '@linaria/react';
import { Trans } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { StyledFormCardTitle } from '@/settings/components/StyledFormCardTitle';

type SettingsPreviewCardProps = {
  preview?: ReactNode;
  content?: ReactNode;
  isPreviewTitleVisible?: boolean;
  previewTitleAction?: ReactNode;
  hasPreviewGutter?: boolean;
};

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

const StyledPreviewTitleRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  min-height: 24px;
`;

const StyledPreviewTitle = styled(StyledFormCardTitle)`
  margin-bottom: 0;
`;

const StyledPreviewContent = styled(Card.Content)`
  background-color: ${themeCssVariables.background.transparent.lighter};
`;

const StyledFlushPreviewContent = styled(StyledPreviewContent)`
  padding: 0;
`;

const StyledContent = styled(Card.Content)`
  padding: 0;
`;

export const SettingsPreviewCard = ({
  preview,
  content,
  isPreviewTitleVisible = true,
  previewTitleAction,
  hasPreviewGutter = true,
}: SettingsPreviewCardProps) => {
  const PreviewContent = hasPreviewGutter
    ? StyledPreviewContent
    : StyledFlushPreviewContent;

  return (
    <StyledContainer>
      {isPreviewTitleVisible && (
        <StyledPreviewTitleRow>
          <StyledPreviewTitle>
            <Trans>Preview</Trans>
          </StyledPreviewTitle>
          {previewTitleAction}
        </StyledPreviewTitleRow>
      )}
      <Card.Root fullWidth>
        {isDefined(preview) && (
          <PreviewContent divider={isDefined(content)}>
            {preview}
          </PreviewContent>
        )}
        {isDefined(content) && <StyledContent>{content}</StyledContent>}
      </Card.Root>
    </StyledContainer>
  );
};
