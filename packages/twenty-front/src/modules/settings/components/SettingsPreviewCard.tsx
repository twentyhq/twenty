import { styled } from '@linaria/react';
import { Trans } from '@lingui/react/macro';
import { type ReactNode, useContext } from 'react';
import { createPortal } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { SettingsPreviewCover } from '@/settings/components/SettingsPreviewCover';
import { StyledFormCardTitle } from '@/settings/components/StyledFormCardTitle';
import { SettingsPreviewSlotContext } from '@/settings/contexts/SettingsPreviewSlotContext';

type SettingsPreviewCardProps = {
  preview?: ReactNode;
  content?: ReactNode;
  isPreviewTitleVisible?: boolean;
  hasPreviewGutter?: boolean;
  isCoverHeightFixed?: boolean;
};

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;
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
  hasPreviewGutter = true,
  isCoverHeightFixed = true,
}: SettingsPreviewCardProps) => {
  const previewSlotElement = useContext(SettingsPreviewSlotContext);

  const PreviewContent = hasPreviewGutter
    ? StyledPreviewContent
    : StyledFlushPreviewContent;

  const hasContent = isDefined(content);

  if (isDefined(previewSlotElement) && isDefined(preview)) {
    return (
      <>
        {createPortal(
          <Card.Root fullWidth>
            <StyledFlushPreviewContent>
              <SettingsPreviewCover isHeightFixed={isCoverHeightFixed}>
                {preview}
              </SettingsPreviewCover>
            </StyledFlushPreviewContent>
          </Card.Root>,
          previewSlotElement,
        )}
        {hasContent && (
          <Card.Root fullWidth>
            <StyledContent>{content}</StyledContent>
          </Card.Root>
        )}
      </>
    );
  }

  return (
    <StyledContainer>
      {isPreviewTitleVisible && (
        <StyledPreviewTitle>
          <Trans>Preview</Trans>
        </StyledPreviewTitle>
      )}
      <Card.Root fullWidth>
        {isDefined(preview) && (
          <PreviewContent divider={hasContent}>{preview}</PreviewContent>
        )}
        {hasContent && <StyledContent>{content}</StyledContent>}
      </Card.Root>
    </StyledContainer>
  );
};
