import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsWizardStepBar } from '@/settings/components/layout/SettingsWizardStepBar';
import { useSettingsRoleSubPageLinks } from '@/settings/roles/hooks/useSettingsRoleSubPageLinks';
import { SettingsRoleDraftSyncEffect } from '@/settings/roles/role/components/SettingsRoleDraftSyncEffect';
import { NavigationButton } from '@/ui/input/components/NavigationButton';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconCheck } from 'twenty-ui/icon';

type SettingsRoleSubPageLayoutProps = {
  roleId: string;
  title: string;
  icon: ReactNode;
  children: ReactNode;
};

export const SettingsRoleSubPageLayout = ({
  roleId,
  title,
  icon,
  children,
}: SettingsRoleSubPageLayoutProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const { breadcrumbLinks, finishPath } = useSettingsRoleSubPageLinks({
    roleId,
    links: [{ children: title }],
  });

  return (
    <SettingsPageLayout
      title={title}
      icon={icon}
      links={breadcrumbLinks}
      secondaryBar={
        <SettingsWizardStepBar
          label={t`Permissions`}
          onBack={() => navigate(finishPath)}
          trailing={
            <NavigationButton
              size="sm"
              to={finishPath}
              variant="solid"
              color="accent"
              startIcon={<IconCheck />}
            >{t`Finish`}</NavigationButton>
          }
        />
      }
    >
      <SettingsRoleDraftSyncEffect roleId={roleId} />
      <SettingsPageContainer>{children}</SettingsPageContainer>
    </SettingsPageLayout>
  );
};
