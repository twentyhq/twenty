import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useObjectMetadataItemsThatCanHavePermission } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectMetadataItemsThatCanHavePermission';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { SETTINGS_ROLE_DETAIL_TABS } from '@/settings/roles/role/constants/SettingsRoleDetailTabs';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { checkIfBillingEntitlementIsEnabledOnWorkspace } from '@/workspace/utils/checkIfBillingEntitlementIsEnabledOnWorkspace';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { t } from '@lingui/core/macro';
import { useEffect, useState } from 'react';
import { BillingEntitlementKey } from '~/generated-metadata/graphql';

type SettingsRoleCreateEffectProps = {
  roleId: string;
};

export const SettingsRoleCreateEffect = ({
  roleId,
}: SettingsRoleCreateEffectProps) => {
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const setSettingsPersistedRole = useSetAtomFamilyState(
    settingsPersistedRoleFamilyState,
    roleId,
  );

  const tabsComponentInstanceId = useWorkspaceSurfaceScopedComponentInstanceId(
    SETTINGS_ROLE_DETAIL_TABS.COMPONENT_INSTANCE_ID + '-' + roleId,
  );

  const setActiveTabId = useSetAtomComponentState(
    activeTabIdComponentState,
    tabsComponentInstanceId,
  );

  const { advancedObjectMetadataItems } =
    useObjectMetadataItemsThatCanHavePermission();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const canUseRowLevelPermissions =
    checkIfBillingEntitlementIsEnabledOnWorkspace(
      BillingEntitlementKey.RLS,
      currentWorkspace,
    );

  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (isInitialized) {
      return;
    }

    setActiveTabId(SETTINGS_ROLE_DETAIL_TABS.TABS_IDS.PERMISSIONS);

    const newRole: RoleWithPartialMembers = {
      id: roleId,
      label: t`Untitled role`,
      description: '',
      icon: 'IconUser',
      canUpdateAllSettings: true,
      canAccessAllTools: true,
      canAccessAllApplications: true,
      authorizedApplicationIds: [],
      canAccessAllInboxChannels: true,
      canReadAllObjectRecords: true,
      canUpdateAllObjectRecords: true,
      canSoftDeleteAllObjectRecords: true,
      canDestroyAllObjectRecords: true,
      canBeAssignedToUsers: true,
      canBeAssignedToAgents: true,
      canBeAssignedToApiKeys: true,
      applicationId: '',
      isEditable: true,
      areRecordPermissionsEditable: true,
      workspaceMembers: [],
      apiKeys: [],
      agents: [],
    };

    setSettingsPersistedRole(undefined);
    setSettingsDraftRole(
      getRoleWithDefaultAdvancedObjectPermissions({
        role: newRole,
        advancedObjectMetadataItems,
        canUseRowLevelPermissions,
      }),
    );
    setIsInitialized(true);
  }, [
    advancedObjectMetadataItems,
    canUseRowLevelPermissions,
    isInitialized,
    roleId,
    setActiveTabId,
    setSettingsDraftRole,
    setSettingsPersistedRole,
  ]);

  return null;
};
