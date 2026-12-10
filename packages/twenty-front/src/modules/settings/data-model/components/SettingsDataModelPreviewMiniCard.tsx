import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledMiniCardRoot = styled(Card.Root)`
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-direction: column;

  & > :last-child {
    flex: 1;
  }
`;

const StyledMiniCardSection = styled(Card.Content)`
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledFlushContainer = styled.div`
  color: ${themeCssVariables.font.color.primary};
  width: 100%;
`;

const StyledFlushSection = styled.div`
  padding: ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[4]};

  &:not(:last-child) {
    border-bottom: 1px solid ${themeCssVariables.border.color.medium};
  }
`;

type SettingsDataModelPreviewMiniCardProps = {
  header: ReactNode;
  children?: ReactNode;
  isFramed?: boolean;
};

export const SettingsDataModelPreviewMiniCard = ({
  header,
  children,
  isFramed = false,
}: SettingsDataModelPreviewMiniCardProps) => {
  const hasBody = isDefined(children);

  if (isFramed) {
    return (
      <StyledMiniCardRoot fullWidth>
        <StyledMiniCardSection divider={hasBody}>
          {header}
        </StyledMiniCardSection>
        {hasBody && <StyledMiniCardSection>{children}</StyledMiniCardSection>}
      </StyledMiniCardRoot>
    );
  }

  return (
    <StyledFlushContainer>
      <StyledFlushSection>{header}</StyledFlushSection>
      {hasBody && <StyledFlushSection>{children}</StyledFlushSection>}
    </StyledFlushContainer>
  );
};
