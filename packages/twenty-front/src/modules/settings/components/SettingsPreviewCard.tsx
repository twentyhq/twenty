import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

type SettingsPreviewCardProps = {
  preview: ReactNode;
  content?: ReactNode;
  hasPreviewGutter?: boolean;
};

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
  hasPreviewGutter = true,
}: SettingsPreviewCardProps) => {
  const PreviewContent = hasPreviewGutter
    ? StyledPreviewContent
    : StyledFlushPreviewContent;

  const hasContent = isDefined(content);

  return (
    <Card.Root fullWidth>
      <PreviewContent divider={hasContent}>{preview}</PreviewContent>
      {hasContent && <StyledContent>{content}</StyledContent>}
    </Card.Root>
  );
};
