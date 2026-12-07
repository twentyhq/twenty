import { GettingStartedOpenedSection } from '@/getting-started/components/GettingStartedOpenedSection';
import { MainNavigationDrawerEmptyState } from '@/navigation/components/MainNavigationDrawerEmptyState';
import { useMainNavigationDrawerEmptyState } from '@/navigation/hooks/useMainNavigationDrawerEmptyState';
import { NavigationDrawerOpenedSection } from '@/navigation-menu-item/display/sections/components/NavigationDrawerOpenedSection';
import { NavigationDrawerWorkspaceSectionSkeletonLoader } from '@/object-metadata/components/NavigationDrawerWorkspaceSectionSkeletonLoader';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

import { styled } from '@linaria/react';
import { lazy, Suspense } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { themeCssVariables } from 'twenty-ui/theme';

const FavoritesSectionDispatcher = lazy(() =>
  import('@/navigation-menu-item/display/sections/favorites/components/FavoritesSectionDispatcher').then(
    (module) => ({
      default: module.FavoritesSectionDispatcher,
    }),
  ),
);

const WorkspaceSectionDispatcher = lazy(() =>
  import('@/navigation-menu-item/display/sections/workspace/components/WorkspaceSectionDispatcher').then(
    (module) => ({
      default: module.WorkspaceSectionDispatcher,
    }),
  ),
);

const NavigationMenuTabContent = lazy(() =>
  import('@/navigation-menu-item/display/containers/components/NavigationMenuTabContent').then(
    (module) => ({
      default: module.NavigationMenuTabContent,
    }),
  ),
);

const StyledScrollableItemsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
`;

const StyledEmptyStateContainer = styled(StyledScrollableItemsContainer)`
  height: 100%;
`;

export const MainNavigationDrawerScrollableItems = () => {
  const { activeNavigationMenuTab, emptyStateReason, isEditingEmptyTab } =
    useMainNavigationDrawerEmptyState();
  const isCustomizableSidebarEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
  );
  const activeNavigationMenuTabId = activeNavigationMenuTab?.id ?? null;

  if (isDefined(emptyStateReason)) {
    return (
      <StyledEmptyStateContainer>
        <NavigationDrawerOpenedSection />
        <GettingStartedOpenedSection />
        <MainNavigationDrawerEmptyState
          reason={emptyStateReason}
          containerId={activeNavigationMenuTabId}
        />
      </StyledEmptyStateContainer>
    );
  }

  const ContentContainer = isEditingEmptyTab
    ? StyledEmptyStateContainer
    : StyledScrollableItemsContainer;
  const emptyTabStateInEditMode = isEditingEmptyTab && (
    <MainNavigationDrawerEmptyState
      reason="empty-tab"
      containerId={activeNavigationMenuTabId}
    />
  );

  if (isDefined(activeNavigationMenuTab)) {
    return (
      <ContentContainer>
        <NavigationDrawerOpenedSection />
        <GettingStartedOpenedSection />
        <Suspense fallback={<NavigationDrawerWorkspaceSectionSkeletonLoader />}>
          <NavigationMenuTabContent
            key={activeNavigationMenuTab.id}
            containerId={activeNavigationMenuTab.id}
          />
        </Suspense>
        {emptyTabStateInEditMode}
      </ContentContainer>
    );
  }

  return (
    <ContentContainer>
      <NavigationDrawerOpenedSection />
      <GettingStartedOpenedSection />
      <Suspense fallback={<NavigationDrawerWorkspaceSectionSkeletonLoader />}>
        {!isCustomizableSidebarEnabled && <FavoritesSectionDispatcher />}
        {isCustomizableSidebarEnabled ? (
          <NavigationMenuTabContent containerId={null} />
        ) : (
          <WorkspaceSectionDispatcher />
        )}
      </Suspense>
      {emptyTabStateInEditMode}
    </ContentContainer>
  );
};
