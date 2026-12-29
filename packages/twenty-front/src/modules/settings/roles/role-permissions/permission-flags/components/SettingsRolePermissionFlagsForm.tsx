import { SettingsRoleSubPageLayout } from '@/settings/roles/components/SettingsRoleSubPageLayout';
import { SettingsRolePermissionFlagsTable } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionFlagsTable';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { getPermissionFlagsWithoutItemActions } from '@/settings/roles/role-permissions/permission-flags/utils/getPermissionFlagsWithoutItemActions';
import { getRolePermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlags';
import { useEditableApplicationGrant } from '@/settings/roles/hooks/useEditableApplicationGrant';
import { getRequiredPermissionFlagUniversalIdentifiers } from '@/settings/roles/role-permissions/permission-flags/utils/getRequiredPermissionFlagUniversalIdentifiers';
import { useSettingsRoleEditability } from '@/settings/roles/hooks/useSettingsRoleEditability';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { type ApplicationAccess } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledCardContainer = styled.div`
  margin-bottom: ${themeCssVariables.spacing[4]};
`;

type SettingsRolePermissionFlagsFormProps = {
  roleId: string;
  title: string;
  icon: ReactNode;
  description: string;
  accessSwitches?: ReactNode;
  applicationId: string | undefined;
  permissionType?: string;
  access: ApplicationAccess;
  children?: ReactNode;
};

export const SettingsRolePermissionFlagsForm = ({
  roleId,
  title,
  icon,
  description,
  accessSwitches,
  applicationId,
  permissionType,
  access,
  children,
}: SettingsRolePermissionFlagsFormProps) => {
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const { isRoleEditable } = useSettingsRoleEditability(roleId);
  const editableApplicationGrant = useEditableApplicationGrant(roleId);
  const permissions = getRolePermissionFlags({
    permissionFlags: getPermissionFlagsWithoutItemActions(
      useSettingsPermissionFlags(),
    ),
    role: settingsDraftRole,
    applicationId,
    permissionType,
  });

  return (
    <SettingsRoleSubPageLayout roleId={roleId} title={title} icon={icon}>
      <Section.Root>
        <Section.Header title={title} description={description} />
        {isDefined(accessSwitches) && (
          <StyledCardContainer>
            <Card.Root>{accessSwitches}</Card.Root>
          </StyledCardContainer>
        )}
        {isNonEmptyArray(permissions) && (
          <SettingsRolePermissionFlagsTable
            roleId={roleId}
            permissions={permissions}
            isEditable={
              (isRoleEditable || isDefined(editableApplicationGrant)) &&
              access.canAccessApplication
            }
            hasAllAccess={access.canAccessAllPermissionFlags}
            requiredUniversalIdentifiers={getRequiredPermissionFlagUniversalIdentifiers(
              editableApplicationGrant?.constraints,
            )}
            requestingApplicationName={
              editableApplicationGrant?.constraints.applicationName
            }
          />
        )}
      </Section.Root>
      {children}
    </SettingsRoleSubPageLayout>
  );
};
