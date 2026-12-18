import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { getAllObjectsOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getAllObjectsOperations';
import { getAllObjectsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getAllObjectsPermissions';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';
import { getRoleWithCanAccessAllApplications } from '@/settings/roles/role-permissions/applications/utils/getRoleWithCanAccessAllApplications';
import { getRecordsGrantOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantOperations';
import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';
import { hasAllAccessSwitches } from '@/settings/roles/role-permissions/permission-flags/utils/hasAllAccessSwitches';
import { SETTINGS_ROLE_APPLICABILITY_OPTIONS } from '@/settings/roles/role-settings/constants/SettingsRoleApplicabilityOptions';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { type SettingsRoleApplication } from '@/settings/roles/role-permissions/applications/types/SettingsRoleApplication';
import {
  type SettingsRoleForm,
  type SettingsRoleFormPermissionFlag,
} from '@/settings/roles/role/types/SettingsRoleForm';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

export const buildRoleSettingsFormAiIntegration = ({
  role,
  isNewRole,
  settingsPagePermissionFlags,
  actionPermissionFlags,
  applications,
  objectMetadataItems,
  isAiChatInboxEnabled,
  onUpdate,
}: {
  role: RoleWithPartialMembers;
  isNewRole: boolean;
  settingsPagePermissionFlags: SettingsRoleFormPermissionFlag[];
  actionPermissionFlags: SettingsRoleFormPermissionFlag[];
  applications: SettingsRoleApplication[];
  objectMetadataItems: Pick<EnrichedObjectMetadataItem, 'id' | 'labelPlural'>[];
  isAiChatInboxEnabled: boolean;
  onUpdate: (update: Partial<RoleWithPartialMembers>) => void;
}): SettingsFormAiIntegration => {
  const currentPermissionFlags = role.permissionFlags ?? [];
  const canSwitchAllAccess = hasAllAccessSwitches(role);

  const getGrantedPermissionFlagKeys = ({
    permissionFlags,
    hasAllAccess,
  }: {
    permissionFlags: SettingsRoleFormPermissionFlag[];
    hasAllAccess: boolean;
  }) =>
    permissionFlags
      .map(({ key }) => key)
      .filter(
        (key) =>
          (hasAllAccess && !canSwitchAllAccess) ||
          currentPermissionFlags.some(({ flag }) => flag === key),
      );

  const getUpdatedPermissionFlags = (
    sections: {
      permissionFlags: SettingsRoleFormPermissionFlag[];
      selectedKeys: string[] | undefined;
    }[],
  ) => {
    const updatedSections = sections.flatMap(
      ({ permissionFlags, selectedKeys }) =>
        isDefined(selectedKeys) ? [{ permissionFlags, selectedKeys }] : [],
    );

    if (updatedSections.length === 0) {
      return undefined;
    }

    const updatedKeys = updatedSections.flatMap(({ permissionFlags }) =>
      permissionFlags.map(({ key }) => key),
    );
    const selectedKeys = updatedSections.flatMap(
      ({ selectedKeys }) => selectedKeys,
    );

    return [
      ...currentPermissionFlags.filter(
        ({ flag }) =>
          !updatedKeys.includes(flag) || selectedKeys.includes(flag),
      ),
      ...updatedKeys
        .filter(
          (key) =>
            selectedKeys.includes(key) &&
            !currentPermissionFlags.some(({ flag }) => flag === key),
        )
        .map((flag) => ({ id: v4(), flag, roleId: role.id })),
    ];
  };

  const getApplicationsUpdate = ({
    canAccessAllApplications,
    usableApplicationIds,
  }: Pick<
    Partial<SettingsRoleForm['values']>,
    'canAccessAllApplications' | 'usableApplicationIds'
  >): Partial<
    Pick<
      RoleWithPartialMembers,
      'canAccessAllApplications' | 'roleApplications'
    >
  > => {
    if (
      !isDefined(canAccessAllApplications) &&
      !isDefined(usableApplicationIds)
    ) {
      return {};
    }

    const roleWithAllApplicationsSwitch = isDefined(canAccessAllApplications)
      ? getRoleWithCanAccessAllApplications({
          role,
          applications,
          canAccessAllApplications,
        })
      : role;

    const updatedRole = isDefined(usableApplicationIds)
      ? applications
          .filter(
            ({ isWorkspaceCustomApplication }) => !isWorkspaceCustomApplication,
          )
          .reduce((currentRole, application) => {
            const canAccessApplication = usableApplicationIds.includes(
              application.id,
            );

            if (
              canAccessApplication ===
              getRoleApplicationAccess({ role: currentRole, application })
                .canAccessApplication
            ) {
              return currentRole;
            }

            return getRoleWithApplicationAccess({
              role: currentRole,
              application,
              access: {
                canAccessApplication,
                ...(canAccessApplication && {
                  canAccessAllPermissionFlags: true,
                }),
              },
            });
          }, roleWithAllApplicationsSwitch)
      : roleWithAllApplicationsSwitch;

    return {
      canAccessAllApplications: updatedRole.canAccessAllApplications,
      roleApplications: updatedRole.roleApplications,
    };
  };

  return buildSettingsFormAiIntegration<SettingsRoleForm>({
    definition: SETTINGS_ROLE_FORM_DEFINITION,
    form: {
      values: {
        ...role,
        assignableTo: SETTINGS_ROLE_APPLICABILITY_OPTIONS.map(
          ({ key }) => key,
        ).filter((key) => role[key]),
        recordPermissions: getAllObjectsOperations(role),
        hasAllSettingsPages: role.canUpdateAllSettings,
        settingsPages: getGrantedPermissionFlagKeys({
          permissionFlags: settingsPagePermissionFlags,
          hasAllAccess: role.canUpdateAllSettings,
        }),
        hasAllActions: role.canAccessAllTools,
        actions: getGrantedPermissionFlagKeys({
          permissionFlags: actionPermissionFlags,
          hasAllAccess: role.canAccessAllTools,
        }),
        usableApplicationIds: applications
          .filter(
            (application) =>
              !application.isWorkspaceCustomApplication &&
              getRoleApplicationAccess({ role, application })
                .canAccessApplication,
          )
          .map(({ id }) => id),
      },
      settingsPagePermissionFlags,
      actionPermissionFlags,
      applications,
      canSwitchAllAccess,
    },
    formType: SettingsFormAiFormType.ROLE,
    examplePrompt: isNewRole
      ? t`What should this role be able to do?`
      : t`What should change on this role?`,
    validationErrors: isNonEmptyString(role.label)
      ? []
      : [{ field: 'label', message: t`Role name cannot be empty` }],
    context: {
      isNewRole,
      assignedTo: {
        workspaceMembers: role.workspaceMembers.length,
        agents: role.agents.length,
        apiKeys: role.apiKeys.length,
      },
      objectsWithOwnAccess: objectMetadataItems
        .filter(({ id }) =>
          hasObjectPermissionOverride({ role, objectMetadataId: id }),
        )
        .map(({ id, labelPlural }) => ({
          object: labelPlural,
          allRecords: getObjectOperations({ role, objectMetadataId: id }),
          someRecords: (role.rowLevelPermissionRules ?? [])
            .filter(({ objectMetadataId }) => objectMetadataId === id)
            .map((rule) => getRecordsGrantOperations({ recordsGrant: rule })),
        })),
      ...(isAiChatInboxEnabled &&
        role.canBeAssignedToUsers && {
          opensEveryInboxChannel: role.canAccessAllInboxChannels,
        }),
    },
    onUpdate: ({
      assignableTo,
      recordPermissions,
      hasAllSettingsPages,
      settingsPages,
      hasAllActions,
      actions,
      canAccessAllApplications,
      usableApplicationIds,
      ...roleUpdate
    }) => {
      const applicability = isDefined(assignableTo)
        ? {
            canBeAssignedToUsers: assignableTo.includes('canBeAssignedToUsers'),
            canBeAssignedToAgents: assignableTo.includes(
              'canBeAssignedToAgents',
            ),
            canBeAssignedToApiKeys: assignableTo.includes(
              'canBeAssignedToApiKeys',
            ),
          }
        : undefined;
      const willHaveAllAccessSwitches = hasAllAccessSwitches({
        ...role,
        ...applicability,
      });

      const getSectionUpdate = ({
        permissionFlags,
        hasAllAccess,
        updatedHasAllAccess,
        selectedKeys,
      }: {
        permissionFlags: SettingsRoleFormPermissionFlag[];
        hasAllAccess: boolean;
        updatedHasAllAccess: boolean | undefined;
        selectedKeys: string[] | undefined;
      }) => {
        const shouldListAllAccess =
          !willHaveAllAccessSwitches &&
          (updatedHasAllAccess ?? hasAllAccess) &&
          (isDefined(applicability) || isDefined(selectedKeys));

        return shouldListAllAccess
          ? {
              permissionFlags,
              hasAllAccess: false,
              selectedKeys:
                selectedKeys ?? permissionFlags.map(({ key }) => key),
            }
          : {
              permissionFlags,
              hasAllAccess: updatedHasAllAccess,
              selectedKeys,
            };
      };

      const settingsPagesUpdate = getSectionUpdate({
        permissionFlags: settingsPagePermissionFlags,
        hasAllAccess: role.canUpdateAllSettings,
        updatedHasAllAccess: hasAllSettingsPages,
        selectedKeys: settingsPages,
      });
      const actionsUpdate = getSectionUpdate({
        permissionFlags: actionPermissionFlags,
        hasAllAccess: role.canAccessAllTools,
        updatedHasAllAccess: hasAllActions,
        selectedKeys: actions,
      });
      const permissionFlags = getUpdatedPermissionFlags([
        settingsPagesUpdate,
        actionsUpdate,
      ]);
      const applicationsUpdate = getApplicationsUpdate({
        canAccessAllApplications,
        usableApplicationIds,
      });

      onUpdate({
        ...roleUpdate,
        ...applicability,
        ...(isDefined(recordPermissions) &&
          getAllObjectsPermissions(recordPermissions)),
        ...(isDefined(settingsPagesUpdate.hasAllAccess) && {
          canUpdateAllSettings: settingsPagesUpdate.hasAllAccess,
        }),
        ...(isDefined(actionsUpdate.hasAllAccess) && {
          canAccessAllTools: actionsUpdate.hasAllAccess,
        }),
        ...(isDefined(permissionFlags) && { permissionFlags }),
        ...applicationsUpdate,
      });
    },
  });
};
