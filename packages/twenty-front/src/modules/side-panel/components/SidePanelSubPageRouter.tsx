import { SIDE_PANEL_SUB_PAGES_CONFIG } from '@/side-panel/constants/SidePanelSubPagesConfig';
import { useSidePanelSubPageHistory } from '@/side-panel/hooks/useSidePanelSubPageHistory';
import { SidePanelSubPageNavigationHeader } from '@/side-panel/pages/common/components/SidePanelSubPageNavigationHeader';
import { styled } from '@linaria/react';
import { type ReactNode, Suspense } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { SidePanelSkeletonLoader } from '~/loading/components/SidePanelSkeletonLoader';

const StyledSubPageContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
`;

type SidePanelSubPageRouterProps = {
  children: ReactNode;
};

export const SidePanelSubPageRouter = ({
  children,
}: SidePanelSubPageRouterProps) => {
  const { currentSidePanelSubPage, goBackFromSidePanelSubPage } =
    useSidePanelSubPageHistory();

  if (!isDefined(currentSidePanelSubPage)) {
    return <>{children}</>;
  }

  const SidePanelSubPageComponent = SIDE_PANEL_SUB_PAGES_CONFIG.get(
    currentSidePanelSubPage.subPage,
  );

  if (!isDefined(SidePanelSubPageComponent)) {
    throw new Error(
      doNotTranslate(
        `Missing side panel sub-page config for "${currentSidePanelSubPage.subPage}". `,
      ) + doNotTranslate('Please add it to SIDE_PANEL_SUB_PAGES_CONFIG.'),
    );
  }

  return (
    <StyledSubPageContainer>
      <SidePanelSubPageNavigationHeader
        title={currentSidePanelSubPage.title}
        onBackClick={goBackFromSidePanelSubPage}
      />
      <Suspense
        key={currentSidePanelSubPage.id}
        fallback={<SidePanelSkeletonLoader />}
      >
        <SidePanelSubPageComponent />
      </Suspense>
    </StyledSubPageContainer>
  );
};
