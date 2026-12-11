import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledMiniCardRoot = styled(Card.Root)`
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex: 1;
  flex-direction: column;

  & > :last-child {
    flex: 1;
  }

  && {
    --card-section-background-color: transparent;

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
  const Section = isFramed ? StyledMiniCardSection : StyledWindowSection;

  return (
    <StyledMiniCardRoot
      fullWidth
      backgroundColor={themeCssVariables.background.primary}
    >
      <Section divider={hasBody}>{header}</Section>
      {hasBody && <Section>{children}</Section>}
    </StyledMiniCardRoot>
  );
};
