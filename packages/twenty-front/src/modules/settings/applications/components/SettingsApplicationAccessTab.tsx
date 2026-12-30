import { isDefined } from 'twenty-shared/utils';

import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { SettingsRolesQueryEffect } from '@/settings/roles/components/SettingsRolesQueryEffect';
import { useEditableApplicationGrant } from '@/settings/roles/hooks/useEditableApplicationGrant';
import { SettingsRolePermissions } from '@/settings/roles/role-permissions/components/SettingsRolePermissions';

type SettingsApplicationAccessTabProps = {
  grantRoleId: string;
};

export const SettingsApplicationAccessTab = ({
  grantRoleId,
}: SettingsApplicationAccessTabProps) => {
  const editableApplicationGrant = useEditableApplicationGrant(grantRoleId);

  return (
    <>
      <SettingsRolesQueryEffect />
      {isDefined(editableApplicationGrant) ? (
        <SettingsRolePermissions
          roleId={grantRoleId}
          areRecordPermissionsEditable
          arePermissionFlagsEditable
          applicationGrantConstraints={editableApplicationGrant.constraints}
        />
      ) : (
        <SettingsSectionSkeletonLoader />
      )}
    </>
  );
};
