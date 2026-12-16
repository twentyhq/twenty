import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { Card } from 'twenty-ui/primitives/surfaces';

const StyledContent = styled(Card.Content)`
  padding: 0;
`;

type SettingsFormCardProps = {
  children: ReactNode;
};

export const SettingsFormCard = ({ children }: SettingsFormCardProps) => (
  <Card.Root fullWidth>
    <StyledContent>{children}</StyledContent>
  </Card.Root>
);
