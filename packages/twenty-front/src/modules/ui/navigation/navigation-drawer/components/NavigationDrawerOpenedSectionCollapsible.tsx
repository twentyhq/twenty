import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledContainer = styled.div`
  margin-bottom: calc(-1 * ${themeCssVariables.spacing[3]});
`;

const StyledContent = styled.div`
  padding-bottom: ${themeCssVariables.spacing[3]};
`;

type NavigationDrawerOpenedSectionCollapsibleProps = {
  isOpen: boolean;
  children: ReactNode;
};

export const NavigationDrawerOpenedSectionCollapsible = ({
  isOpen,
  children,
}: NavigationDrawerOpenedSectionCollapsibleProps) => (
  <StyledContainer>
    <Collapsible.Root open={isOpen}>
      <Collapsible.Panel>
        <StyledContent>{children}</StyledContent>
      </Collapsible.Panel>
    </Collapsible.Root>
  </StyledContainer>
);
