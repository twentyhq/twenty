import { StandalonePageCommandMenu } from '@/command-menu-item/components/StandalonePageCommandMenu';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { SettingsEditableTitle } from '@/settings/components/SettingsEditableTitle';
import { SettingsSecondaryBar } from '@/settings/components/layout/SettingsSecondaryBar';
import { SETTINGS_COMMAND_MENU_INSTANCE_ID } from '@/settings/constants/SettingsCommandMenuInstanceId';
import { SidePanelPageTitleSyncEffect } from '@/side-panel/components/SidePanelPageTitleSyncEffect';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { type BreadcrumbProps } from '@/ui/navigation/bread-crumb/types/BreadcrumbProps';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { useId, type JSX, type ReactNode } from 'react';
import { ContextStorePageType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

type SettingsPageLayoutProps = {
  links: BreadcrumbProps['links'];
  title?: ReactNode;
  pageTitle?: string;
  icon?: ReactNode;
  actionButton?: ReactNode;
  secondaryBar?: ReactNode;
  children: ReactNode;
  tag?: JSX.Element;
  titleColor?: string;
};

export const SettingsPageLayout = ({
  links,
  title,
  pageTitle,
  icon,
  actionButton,
  secondaryBar,
  children,
  tag,
  titleColor,
}: SettingsPageLayoutProps) => {
  const titleInstanceId = useId();
  const isCustomizableSidebarEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
  );
  const workspaceSurface = useWorkspaceSurface();
  const shouldShowHeaderCommands =
    isCustomizableSidebarEnabled && workspaceSurface.type === 'main';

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
            links={links}
            title={formattedTitle}
            icon={icon}
            tag={tag}
            actionButton={
              shouldShowHeaderCommands ? (
                <>
                  {actionButton}
                  <CommandMenuComponentInstanceContext.Provider
                    value={{ instanceId: SETTINGS_COMMAND_MENU_INSTANCE_ID }}
                  >
                    <StandalonePageCommandMenu
                      pageType={ContextStorePageType.Settings}
                      isEditable={false}
                    />
                  </CommandMenuComponentInstanceContext.Provider>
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
        {children}
      </PageCardLayout>
    </>
  );
};
