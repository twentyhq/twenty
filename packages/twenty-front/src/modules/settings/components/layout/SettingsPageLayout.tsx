import { styled } from '@linaria/react';

import { SettingsEditableTitle } from '@/settings/components/SettingsEditableTitle';
import { SettingsSecondaryBar } from '@/settings/components/layout/SettingsSecondaryBar';
import { SidePanelPageTitleSyncEffect } from '@/side-panel/components/SidePanelPageTitleSyncEffect';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { type BreadcrumbProps } from '@/ui/navigation/bread-crumb/types/BreadcrumbProps';
import { useId, type JSX, type ReactNode } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { useLingui } from '@lingui/react/macro';

const StyledFloatingContentAnchor = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  position: relative;
`;

type SettingsPageSection = 'user' | 'workspace' | 'admin';

type SettingsPageLayoutProps = {
  section?: SettingsPageSection;
  links: BreadcrumbProps['links'];
  title?: ReactNode;
  pageTitle?: string;
  icon?: ReactNode;
  actionButton?: ReactNode;
  secondaryBar?: ReactNode;
  floatingContent?: ReactNode;
  children: ReactNode;
  tag?: JSX.Element;
  titleColor?: string;
};

export const SettingsPageLayout = ({
  section,
  links,
  title,
  pageTitle,
  icon,
  actionButton,
  secondaryBar,
  floatingContent,
  children,
  tag,
  titleColor,
}: SettingsPageLayoutProps) => {
  const { t } = useLingui();
  const titleInstanceId = useId();
  const sectionLinks: Record<SettingsPageSection, BreadcrumbProps['links'][0]> =
    {
      user: {
        children: t`User`,
        href: getSettingsPath(SettingsPath.ProfilePage),
      },
      workspace: {
        children: t`Workspace`,
        href: getSettingsPath(SettingsPath.General),
      },
      admin: {
        children: t`Other`,
        href: getSettingsPath(SettingsPath.AdminPanel),
      },
    };
  const workspaceSurface = useWorkspaceSurface();
  const shouldShowHeaderCommands = workspaceSurface.type === 'main';

  const sidePanelPageTitle =
    pageTitle ??
    (typeof title === 'string'
      ? title
      : links.findLast(({ children }) => typeof children === 'string')
          ?.children);

  const formattedTitle =
    typeof title === 'string' ? (
      <SettingsEditableTitle
        disabled
        instanceId={`settings-page-layout-title-${titleInstanceId}`}
        textColor={titleColor}
        value={title}
      />
    ) : (
      title
    );

  return (
    <>
      <SidePanelPageTitleSyncEffect
        pageTitle={
          typeof sidePanelPageTitle === 'string'
            ? sidePanelPageTitle
            : undefined
        }
      />
      <PageCardLayout
        header={
          <PageCardHeader
            links={
              isDefined(section) ? [sectionLinks[section], ...links] : links
            }
            title={formattedTitle}
            icon={icon}
            tag={tag}
            actionButton={
              shouldShowHeaderCommands ? (
                <>
                  {actionButton}
                  <SidePanelToggleButton />
                </>
              ) : (
                actionButton
              )
            }
            centerTitle
            titleColor={titleColor}
          />
        }
        secondaryBar={
          isDefined(secondaryBar) ? (
            <SettingsSecondaryBar>{secondaryBar}</SettingsSecondaryBar>
          ) : undefined
        }
      >
        {isDefined(floatingContent) ? (
          <StyledFloatingContentAnchor>
            {children}
            {floatingContent}
          </StyledFloatingContentAnchor>
        ) : (
          children
        )}
      </PageCardLayout>
    </>
  );
};
