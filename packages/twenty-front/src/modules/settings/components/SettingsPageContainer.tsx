import { SaveSettingsPageScrollPositionEffect } from '@/settings/components/SaveSettingsPageScrollPositionEffect';
import { SETTINGS_CONTENT_MAX_WIDTH } from '@/settings/constants/SettingsContentMaxWidth';
import { useIsMobile } from 'twenty-ui/utilities';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { ScrollRestorationEffect } from '@/ui/utilities/scroll/components/ScrollRestorationEffect';
import { ScrollWrapper } from '@/ui/utilities/scroll/components/ScrollWrapper';
import { styled } from '@linaria/react';
import { type ReactNode, useMemo } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const SETTINGS_PATHS_BY_LENGTH = Object.values(SettingsPath).sort(
  (a, b) => b.length - a.length,
);

const getMatchingSettingsPath = (pathname: string) =>
  SETTINGS_PATHS_BY_LENGTH.find((path) => {
    const settingsPath = getSettingsPath(path);
    const match = matchPath(settingsPath, pathname);

    return isDefined(match);
  });

const StyledSettingsPageContainer = styled.div<{
  width?: number;
  isMobile?: boolean;
  isInSidePanel?: boolean;
  overflow?: 'auto' | 'visible';
}>`
  --settings-page-container-padding-top: ${({ isInSidePanel }) =>
    isInSidePanel
      ? themeCssVariables.spacing[4]
      : themeCssVariables.spacing[6]};
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
  margin: 0 auto;
  max-width: ${SETTINGS_CONTENT_MAX_WIDTH}px;
  overflow: ${({ overflow = 'auto' }) => overflow};
  padding: var(--settings-page-container-padding-top)
    ${({ isInSidePanel }) =>
      isInSidePanel
        ? themeCssVariables.spacing[4]
        : themeCssVariables.spacing[8]}
    ${themeCssVariables.spacing[8]};
  padding-bottom: ${themeCssVariables.spacing[20]};
  width: ${({ width, isMobile }) => {
    if (isDefined(width)) {
      return width + 'px';
    }
    if (isMobile) {
      return 'unset';
    }
    return '100%';
  }};
`;

export const SettingsPageContainer = ({
  children,
  overflow = 'auto',
}: {
  children: ReactNode;
  overflow?: 'auto' | 'visible';
}) => {
  const isMobile = useIsMobile();
  const workspaceSurface = useWorkspaceSurface();
  const location = useLocation();
  const settingsPath = getMatchingSettingsPath(location.pathname);

  const componentInstanceId = useWorkspaceSurfaceScopedComponentInstanceId(
    `scroll-wrapper-settings-page-container-${settingsPath}`,
  );

  const scrollStorageKey = `scroll-${location.pathname}-${componentInstanceId}`;
  const savedScrollTop = useMemo(() => {
    const storedScrollTop = sessionStorage.getItem(scrollStorageKey);

    if (!isDefined(storedScrollTop)) {
      return;
    }

    const scrollTop = Number(storedScrollTop);

    return Number.isFinite(scrollTop) && scrollTop > 0 ? scrollTop : undefined;
  }, [scrollStorageKey]);

  return (
    <ScrollWrapper componentInstanceId={componentInstanceId}>
      <StyledSettingsPageContainer
        isMobile={isMobile}
        isInSidePanel={workspaceSurface.type === 'side-panel'}
        overflow={overflow}
      >
        {children}
      </StyledSettingsPageContainer>
      {isDefined(savedScrollTop) && (
        <ScrollRestorationEffect
          key={scrollStorageKey}
          scrollTop={savedScrollTop}
          shouldWaitForVerticalOverflow
        />
      )}
      <SaveSettingsPageScrollPositionEffect storageKey={scrollStorageKey} />
    </ScrollWrapper>
  );
};
