import { NAVIGATION_DRAWER_SECTIONS_GAP } from '@/ui/navigation/navigation-drawer/constants/NavigationDrawerSectionsGap';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { Collapsible } from 'twenty-ui/primitives/layout';

const StyledContainer = styled.div`
  margin-bottom: calc(-1 * ${NAVIGATION_DRAWER_SECTIONS_GAP});
`;

const StyledContent = styled.div`
  padding-bottom: ${NAVIGATION_DRAWER_SECTIONS_GAP};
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
