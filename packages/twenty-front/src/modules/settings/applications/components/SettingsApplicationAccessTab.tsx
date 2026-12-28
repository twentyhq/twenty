import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { SettingsRolesQueryEffect } from '@/settings/roles/components/SettingsRolesQueryEffect';
import { SettingsRolePermissionsObjectsSection } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectsSection';
import { SettingsRoleRequiredRecordsContext } from '@/settings/roles/role-permissions/object-overrides/contexts/SettingsRoleRequiredRecordsContext';
import { SettingsRoleDraftSyncEffect } from '@/settings/roles/role/components/SettingsRoleDraftSyncEffect';
import { useSettingsPersistedRoleManifest } from '@/settings/roles/hooks/useSettingsPersistedRoleManifest';

type SettingsApplicationAccessTabProps = {
  applicationName: string;
  grantRoleId: string;
  requestedRoleId: string | null | undefined;
};

export const SettingsApplicationAccessTab = ({
  applicationName,
  grantRoleId,
  requestedRoleId,
}: SettingsApplicationAccessTabProps) => {
  const { t } = useLingui();

  const grantRoleManifest = useSettingsPersistedRoleManifest(grantRoleId);
  const requestedRoleManifest = useSettingsPersistedRoleManifest(
    requestedRoleId ?? '',
  );

  return (
    <>
      <SettingsRolesQueryEffect />
      <SettingsRoleDraftSyncEffect roleId={grantRoleId} />
      {isDefined(grantRoleManifest) &&
      (!isDefined(requestedRoleId) || isDefined(requestedRoleManifest)) ? (
        <SettingsRoleRequiredRecordsContext.Provider
          value={{
            requestedRole: requestedRoleManifest ?? {},
            grantedRole: grantRoleManifest,
            requiredReason: t`Requested by ${applicationName}`,
          }}
        >
          <SettingsRolePermissionsObjectsSection
            roleId={grantRoleId}
            isEditable
          />
        </SettingsRoleRequiredRecordsContext.Provider>
      ) : (
        <SettingsSectionSkeletonLoader />
      )}
    </>
  );
};
