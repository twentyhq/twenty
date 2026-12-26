import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsTabBar } from '@/settings/components/layout/SettingsTabBar';
import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { SettingsRoleAssignment } from '@/settings/roles/role-assignment/components/SettingsRoleAssignment';
import { useIsRoleInboxChannelAccessDirty } from '@/settings/roles/role-permissions/inbox-channels/hooks/useIsRoleInboxChannelAccessDirty';
import { useResetRoleInboxChannelAccess } from '@/settings/roles/role-permissions/inbox-channels/hooks/useResetRoleInboxChannelAccess';
import { useSaveRoleInboxChannelAccess } from '@/settings/roles/role-permissions/inbox-channels/hooks/useSaveRoleInboxChannelAccess';
import { SettingsRolePermissions } from '@/settings/roles/role-permissions/components/SettingsRolePermissions';
import { SettingsRoleSettings } from '@/settings/roles/role-settings/components/SettingsRoleSettings';
import { SettingsRoleFormAi } from '@/settings/roles/role/components/SettingsRoleFormAi';
import { SettingsRoleLabelContainer } from '@/settings/roles/role/components/SettingsRoleLabelContainer';
import { SETTINGS_ROLE_DETAIL_TABS } from '@/settings/roles/role/constants/SettingsRoleDetailTabs';
import { useSaveDraftRoleToDB } from '@/settings/roles/role/hooks/useSaveDraftRoleToDB';
import { isDraftRoleDirty } from '@/settings/roles/role/utils/isDraftRoleDirty';
import { useSettingsRoleEditability } from '@/settings/roles/hooks/useSettingsRoleEditability';
import { useSettingsRoleTargets } from '@/settings/roles/hooks/useSettingsRoleTargets';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { settingsInitialDraftRoleFamilyState } from '@/settings/roles/states/settingsInitialDraftRoleFamilyState';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useLoadCurrentUser } from '@/users/hooks/useLoadCurrentUser';
import { useRefreshInboxChannels } from '@/inbox/hooks/useRefreshInboxChannels';
import { SETTINGS_MEMBERS_PAGE } from '@/settings/members/constants/SettingsMembersPage';
import { useState } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { IconLock, IconSettings, IconUserPlus } from 'twenty-ui/icon';

import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';
import { useLingui } from '@lingui/react/macro';

type SettingsRoleProps = {
  roleId: string;
  isCreateMode: boolean;
};

export const SettingsRole = ({ roleId, isCreateMode }: SettingsRoleProps) => {
  const { t } = useLingui();
  const tabsComponentInstanceId = useWorkspaceSurfaceScopedComponentInstanceId(
    SETTINGS_ROLE_DETAIL_TABS.COMPONENT_INSTANCE_ID + '-' + roleId,
  );

  const activeTabId = useAtomComponentStateValue(
    activeTabIdComponentState,
    tabsComponentInstanceId,
  );

  const navigateSettings = useNavigateSettings();

  const [isSaving, setIsSaving] = useState(false);

  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsInitialDraftRole = useSetAtomFamilyState(
    settingsInitialDraftRoleFamilyState,
    roleId,
  );

  const settingsPersistedRole = useAtomFamilyStateValue(
    settingsPersistedRoleFamilyState,
    roleId,
  );

  const { loadCurrentUser } = useLoadCurrentUser();
  const { refreshInboxChannels } = useRefreshInboxChannels();
  const isRoleInboxChannelAccessDirty =
    useIsRoleInboxChannelAccessDirty(roleId);
  const { saveRoleInboxChannelAccess } = useSaveRoleInboxChannelAccess(roleId);
  const { resetRoleInboxChannelAccess } =
    useResetRoleInboxChannelAccess(roleId);

  const { enqueueToast } = useToast();

  const { saveDraftRoleToDB } = useSaveDraftRoleToDB({
    isCreateMode,
    roleId,
    draftRole: settingsDraftRole,
    newRoleTargets: useSettingsRoleTargets(roleId),
    onSuccess: async (savedRoleId) => {
      if (isCreateMode) {
        navigateSettings(SettingsPath.RoleDetail, { roleId: savedRoleId });
      }
    },
  });

  const { isRoleEditable, areRecordPermissionsEditable } =
    useSettingsRoleEditability(roleId);

  const tabs = [
    {
      id: SETTINGS_ROLE_DETAIL_TABS.TABS_IDS.PERMISSIONS,
      title: t`Permissions`,
      Icon: IconLock,
    },
    {
      id: SETTINGS_ROLE_DETAIL_TABS.TABS_IDS.ASSIGNMENT,
      title: t`Assignment`,
      Icon: IconUserPlus,
    },
    {
      id: SETTINGS_ROLE_DETAIL_TABS.TABS_IDS.SETTINGS,
      title: t`Settings`,
      Icon: IconSettings,
    },
  ];

  const isRoleDirty =
    isCreateMode ||
    isDraftRoleDirty({
      draftRole: settingsDraftRole,
      savedRole: settingsPersistedRole?.manifest,
    });
  const isDirty = isRoleDirty || isRoleInboxChannelAccessDirty;

  const handleCancel = () => {
    resetRoleInboxChannelAccess();

    if (isCreateMode) {
      setSettingsDraftRole(DEFAULT_SETTINGS_DRAFT_ROLE);
      navigateSettings(SettingsPath.Roles);
      return;
    }

    if (isDefined(settingsPersistedRole)) {
      setSettingsDraftRole(settingsPersistedRole.manifest);
    }
  };

  const handleSave = async () => {
    if (settingsDraftRole.label === '') {
      enqueueToast({
        status: 'error',
        children: t`Role name cannot be empty`,
      });
      return;
    }

    setIsSaving(true);

    try {
      if (isRoleDirty) {
        const savedRole = await saveDraftRoleToDB();

        if (isDefined(savedRole)) {
          setSettingsInitialDraftRole(savedRole.manifest);
          setSettingsDraftRole((currentDraftRole) =>
            isDeeplyEqual(currentDraftRole, settingsDraftRole)
              ? savedRole.manifest
              : currentDraftRole,
          );
        }

        await loadCurrentUser();
      }
      if (isRoleInboxChannelAccessDirty) {
        await saveRoleInboxChannelAccess();
      } else if (
        settingsDraftRole.canAccessAllInboxChannels !==
        settingsPersistedRole?.manifest.canAccessAllInboxChannels
      ) {
        await refreshInboxChannels();
      }
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SettingsPageLayout
      title={<SettingsRoleLabelContainer roleId={roleId} />}
      pageTitle={settingsDraftRole.label}
      secondaryBar={
        <SettingsTabBar
          aria-label={t`Role settings`}
          tabs={tabs}
          componentInstanceId={tabsComponentInstanceId}
        />
      }
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        {
          children: t(SETTINGS_MEMBERS_PAGE.label),
          href: getSettingsPath(SettingsPath.WorkspaceMembersPage),
        },
        {
          children: t`Roles`,
          href: getSettingsPath(SettingsPath.Roles),
        },
        {
          children: settingsDraftRole.label,
        },
      ]}
      actionButton={
        areRecordPermissionsEditable &&
        isDirty && (
          <SaveAndCancelButtons
            onSave={handleSave}
            onCancel={handleCancel}
            isLoading={isSaving}
          />
        )
      }
      floatingContent={
        isRoleEditable ? (
          <SettingsRoleFormAi
            key={roleId}
            roleId={roleId}
            isCreateMode={isCreateMode}
          />
        ) : undefined
      }
    >
      <SettingsPageContainer>
        {activeTabId === SETTINGS_ROLE_DETAIL_TABS.TABS_IDS.ASSIGNMENT && (
          <SettingsRoleAssignment roleId={roleId} isCreateMode={isCreateMode} />
        )}
        {activeTabId === SETTINGS_ROLE_DETAIL_TABS.TABS_IDS.PERMISSIONS && (
          <SettingsRolePermissions
            roleId={roleId}
            areRecordPermissionsEditable={areRecordPermissionsEditable}
            arePermissionFlagsEditable={isRoleEditable}
          />
        )}
        {activeTabId === SETTINGS_ROLE_DETAIL_TABS.TABS_IDS.SETTINGS && (
          <SettingsRoleSettings
            roleId={roleId}
            isEditable={isRoleEditable}
            isCreateMode={isCreateMode}
          />
        )}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
