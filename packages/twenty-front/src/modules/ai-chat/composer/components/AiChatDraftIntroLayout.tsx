import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReactNode } from 'react';
import { Heading, Text } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledIntro = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  text-align: center;
`;

const StyledNames = styled.div`
  align-items: center;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

type AiChatDraftIntroLayoutProps = {
  visual: ReactNode;
  title: string;
  status: string;
  children?: ReactNode;
};

export const AiChatDraftIntroLayout = ({
  visual,
  title,
  status,
  children,
}: AiChatDraftIntroLayoutProps) => (
  <StyledIntro>
    {visual}
    <StyledNames>
      <Heading level={2} size="lg">
        {title}
      </Heading>
      {isNonEmptyString(status) && <Text color="tertiary">{status}</Text>}
    </StyledNames>
    {children}
  </StyledIntro>
);
