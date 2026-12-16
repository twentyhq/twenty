import { StyledFullScreenContent } from '@/ui/layout/fullscreen/components/StyledFullScreenContent';
import { RootStackingContextZIndices } from '@/ui/layout/constants/RootStackingContextZIndices';
import { PageHeader } from '@/ui/layout/page/components/PageHeader';
import { Breadcrumb } from '@/ui/navigation/bread-crumb/components/Breadcrumb';
import { type BreadcrumbProps } from '@/ui/navigation/bread-crumb/types/BreadcrumbProps';
import { styled } from '@linaria/react';
import { forwardRef, type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledFullScreenOverlay = styled.div`
  background: ${themeCssVariables.background.primary};
  bottom: 0;
  display: flex;
  flex-direction: column;
  height: calc(100vh / var(--t-zoom, 1));
  left: 0;
  position: fixed;
  right: 0;
  top: 0;
  width: 100%;
  z-index: ${RootStackingContextZIndices.RootModal};
`;

const StyledModalContent = styled(StyledFullScreenContent)`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};

  > * {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    row-gap: ${themeCssVariables.spacing[5]};
  }
`;

type FullScreenModalProps = {
  children: React.ReactNode;
  links: BreadcrumbProps['links'];
  onClose: () => void;
  hasClosePageButton?: boolean;
  actions?: ReactNode;
};

export const FullScreenModal = forwardRef<HTMLDivElement, FullScreenModalProps>(
  ({ children, links, onClose, hasClosePageButton = true, actions }, ref) => {
    return (
      <StyledFullScreenOverlay
        ref={ref}
        data-globally-prevent-click-outside="true"
        tabIndex={-1}
      >
        <PageHeader
          title={<Breadcrumb links={links} />}
          hasClosePageButton={hasClosePageButton}
          onClosePage={onClose}
        >
          {actions}
        </PageHeader>
        <StyledModalContent>{children}</StyledModalContent>
      </StyledFullScreenOverlay>
    );
  },
);
