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
import { SettingsSharedItemsSection } from '@/settings/roles/role-permissions/shared-items/components/SettingsSharedItemsSection';
import { SettingsRoleSettings } from '@/settings/roles/role-settings/components/SettingsRoleSettings';
import { SettingsRoleFormAi } from '@/settings/roles/role/components/SettingsRoleFormAi';
import { SettingsRoleLabelContainer } from '@/settings/roles/role/components/SettingsRoleLabelContainer';
import { SETTINGS_ROLE_DETAIL_TABS } from '@/settings/roles/role/constants/SettingsRoleDetailTabs';
import { useSettingsRoleDraft } from '@/settings/roles/role/hooks/useSettingsRoleDraft';
import { useSettingsRoleEditability } from '@/settings/roles/hooks/useSettingsRoleEditability';
import { useSettingsRoleTargets } from '@/settings/roles/hooks/useSettingsRoleTargets';
import { useWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';
import { activeTabIdComponentState } from '@/ui/layout/tab-list/states/activeTabIdComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useLoadCurrentUser } from '@/users/hooks/useLoadCurrentUser';
import { useRefreshInboxChannels } from '@/inbox/hooks/useRefreshInboxChannels';
import { SETTINGS_MEMBERS_PAGE } from '@/settings/members/constants/SettingsMembersPage';
import { useState } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { IconLock, IconSettings, IconUserPlus } from 'twenty-ui/icon';

import { useNavigateSettings } from '~/hooks/useNavigateSettings';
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

  const { loadCurrentUser } = useLoadCurrentUser();
  const { refreshInboxChannels } = useRefreshInboxChannels();
  const isRoleInboxChannelAccessDirty =
    useIsRoleInboxChannelAccessDirty(roleId);
  const { saveRoleInboxChannelAccess } = useSaveRoleInboxChannelAccess(roleId);
  const { resetRoleInboxChannelAccess } =
    useResetRoleInboxChannelAccess(roleId);

  const { enqueueToast } = useToast();

  const {
    settingsDraftRole,
    setSettingsDraftRole,
    settingsPersistedRole,
    isDraftDirty,
    saveDraftRole,
    resetDraftRole,
  } = useSettingsRoleDraft({
    isCreateMode,
    roleId,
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

  const isRoleDirty = isCreateMode || isDraftDirty;
  const isDirty = isRoleDirty || isRoleInboxChannelAccessDirty;

  const handleCancel = () => {
    resetRoleInboxChannelAccess();

    if (isCreateMode) {
      setSettingsDraftRole(DEFAULT_SETTINGS_DRAFT_ROLE);
      navigateSettings(SettingsPath.Roles);
      return;
    }

    resetDraftRole();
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
        await saveDraftRole();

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
          <>
            <SettingsRolePermissions
              roleId={roleId}
              areRecordPermissionsEditable={areRecordPermissionsEditable}
              arePermissionFlagsEditable={isRoleEditable}
            />
            {!isCreateMode && (
              <SettingsSharedItemsSection
                principal={{ roleId }}
                description={t`Items people shared with this role, on top of the permissions above`}
              />
            )}
          </>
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
