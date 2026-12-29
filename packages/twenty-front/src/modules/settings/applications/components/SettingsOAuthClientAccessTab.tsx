import { useLingui } from '@lingui/react/macro';
import { type RoleManifest } from 'twenty-shared/application';

import { SettingsRolePermissionsObjectsSection } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectsSection';
import { SettingsRoleDraftSyncEffect } from '@/settings/roles/role/components/SettingsRoleDraftSyncEffect';

type SettingsOAuthClientAccessTabProps = {
  applicationId: string;
  applicationName: string;
  savedRole: RoleManifest;
};

export const SettingsOAuthClientAccessTab = ({
  applicationId,
  applicationName,
  savedRole,
}: SettingsOAuthClientAccessTabProps) => {
  const { t } = useLingui();

  return (
    <>
      <SettingsRoleDraftSyncEffect
        roleId={applicationId}
        savedRoleManifest={savedRole}
      />
      <SettingsRolePermissionsObjectsSection
        roleId={applicationId}
        isEditable
        applicationGrantConstraints={{
          requestedRole: {},
          grantedRole: savedRole,
          applicationName,
        }}
        description={t`What ${applicationName} can do with records, within each member's own role. Once limited, it also loses workflows, agents, the data model, app management, members, security, API keys, webhooks and workspace settings. Other permissions, such as sending emails, stay.`}
      />
    </>
  );
};
