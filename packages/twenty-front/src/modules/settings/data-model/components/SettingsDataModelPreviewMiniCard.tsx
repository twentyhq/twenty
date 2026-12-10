import { styled } from '@linaria/react';
import { type ReactNode, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { SettingsPreviewCoverContext } from '@/settings/contexts/SettingsPreviewCoverContext';

const StyledMiniCardRoot = styled(Card.Root)`
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-direction: column;

  & > :last-child {
    flex: 1;
  }

  &[data-in-cover] {
    --card-section-background-color: transparent;
    flex: 1;

    & > [data-divider] {
      border-bottom-color: ${themeCssVariables.border.color.light};
    }
  }
`;

const StyledMiniCardSection = styled(Card.Content)`
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledWindowSection = styled(Card.Content)`
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[4]};

  &:first-child {
    padding-top: ${themeCssVariables.spacing[3]};
  }
`;

const StyledFlushContainer = styled.div`
  color: ${themeCssVariables.font.color.primary};
  width: 100%;
`;

const StyledFlushSection = styled.div`
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[4]};

  &:first-child {
    padding-top: ${themeCssVariables.spacing[3]};
  }

  &:last-child {
    padding-bottom: ${themeCssVariables.spacing[3]};
  }

  &:not(:last-child) {
    border-bottom: 1px solid ${themeCssVariables.border.color.light};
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
  const isInCover = useContext(SettingsPreviewCoverContext);
  const hasBody = isDefined(children);

  if (isFramed || isInCover) {
    const Section = isFramed ? StyledMiniCardSection : StyledWindowSection;

    return (
      <StyledMiniCardRoot
        fullWidth
        backgroundColor={
          isInCover ? themeCssVariables.background.primary : undefined
        }
        data-in-cover={isInCover || undefined}
      >
        <Section divider={hasBody}>{header}</Section>
        {hasBody && <Section>{children}</Section>}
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
