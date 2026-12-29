import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isNonEmptyArray } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconApps } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { AppChip } from '@/applications/components/AppChip';
import { getPermissionApplications } from '@/applications/utils/getPermissionApplications';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { SettingsRolePermissionsNavigationTableRow } from '@/settings/roles/role-permissions/components/SettingsRolePermissionsNavigationTableRow';
import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { isRoleSwitchRequiredByApplication } from '@/settings/roles/role-permissions/permission-flags/utils/isRoleSwitchRequiredByApplication';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { getGrantedPermissionFlagCount } from '@/settings/roles/role-permissions/permission-flags/utils/getGrantedPermissionFlagCount';
import { getRolePermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlags';
import { getRolePermissionFlagsAccessSummary } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlagsAccessSummary';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

const StyledCardContainer = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

type SettingsRolePermissionsApplicationsSectionProps = {
  roleId: string;
  isEditable: boolean;
  applicationGrantConstraints?: ApplicationGrantConstraints;
};

export const SettingsRolePermissionsApplicationsSection = ({
  roleId,
  isEditable,
  applicationGrantConstraints,
}: SettingsRolePermissionsApplicationsSectionProps) => {
  const { t } = useLingui();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const applications = getPermissionApplications(currentWorkspace);
  const permissionFlags = useSettingsPermissionFlags();
  const requestingApplicationName =
    applicationGrantConstraints?.applicationName;
  const isAllApplicationsRequired = isRoleSwitchRequiredByApplication({
    applicationGrantConstraints,
    roleSwitch: 'canAccessAllApplications',
  });

  return (
    <Section.Root>
      <Section.Header
        title={t`Apps`}
        description={t`Apps installed in this workspace or connected by its members`}
      />
      <StyledCardContainer>
        <Card.Root>
          <SettingsOptionCardContentSwitch
            Icon={IconApps}
            title={t(
              SETTINGS_ROLE_FORM_DEFINITION.canAccessAllApplications.label,
            )}
            description={
              isAllApplicationsRequired
                ? t`Requested by ${requestingApplicationName}`
                : t`Default for every app without its own setting, with all its permissions`
            }
            checked={settingsDraftRole.canAccessAllApplications ?? false}
            disabled={!isEditable || isAllApplicationsRequired}
            onChange={() =>
              setSettingsDraftRole((currentSettingsDraftRole) => ({
                ...currentSettingsDraftRole,
                canAccessAllApplications:
                  !currentSettingsDraftRole.canAccessAllApplications,
              }))
            }
          />
        </Card.Root>
      </StyledCardContainer>
      {isNonEmptyArray(applications) && (
        <Table>
          <TableRow
            gridTemplateColumns={OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS}
          >
            <TableHeader>{t`Name`}</TableHeader>
            <TableHeader>{t`Access`}</TableHeader>
            <TableHeader />
          </TableRow>
          <TableBody>
            {applications.map((application) => {
              const permissions = getRolePermissionFlags({
                permissionFlags,
                role: settingsDraftRole,
                applicationId: application.id,
              });

              return (
                <SettingsRolePermissionsNavigationTableRow
                  key={application.id}
                  to={getSettingsPath(SettingsPath.RoleApplication, {
                    roleId,
                    applicationId: application.id,
                  })}
                  icon={<AppChip applicationId={application.id} chipOnly />}
                  name={application.name}
                  access={getRolePermissionFlagsAccessSummary({
                    access: getRoleApplicationAccess({
                      role: settingsDraftRole,
                      application,
                    }),
                    grantedPermissionFlagCount: getGrantedPermissionFlagCount({
                      role: settingsDraftRole,
                      permissions,
                    }),
                    permissionFlagCount: permissions.length,
                  })}
                />
              );
            })}
          </TableBody>
        </Table>
      )}
    </Section.Root>
  );
};
