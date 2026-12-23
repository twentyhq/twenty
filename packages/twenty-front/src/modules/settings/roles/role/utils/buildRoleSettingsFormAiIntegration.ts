import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { getAllObjectsOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getAllObjectsOperations';
import { getAllObjectsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getAllObjectsPermissions';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';
import { getRecordsGrantOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantOperations';
import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';
import { shouldShowAllAccessSwitch } from '@/settings/roles/role-permissions/permission-flags/utils/shouldShowAllAccessSwitch';
import { SETTINGS_ROLE_APPLICABILITY_OPTIONS } from '@/settings/roles/role-settings/constants/SettingsRoleApplicabilityOptions';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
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
  applications: PermissionApplication[];
  objectMetadataItems: Pick<EnrichedObjectMetadataItem, 'id' | 'labelPlural'>[];
  isAiChatInboxEnabled: boolean;
  onUpdate: (update: Partial<RoleWithPartialMembers>) => void;
}): SettingsFormAiIntegration => {
  const currentPermissionFlags = role.permissionFlags ?? [];

  const isGranted = (permissionFlagUniversalIdentifier: string) =>
    currentPermissionFlags.some(
      (currentPermissionFlag) =>
        currentPermissionFlag.permissionFlagUniversalIdentifier ===
        permissionFlagUniversalIdentifier,
    );

  const getGrantedPermissionFlagUniversalIdentifiers = (
    permissionFlags: SettingsRoleFormPermissionFlag[],
  ) =>
    permissionFlags
      .map(({ universalIdentifier }) => universalIdentifier)
      .filter(isGranted);

  const getUpdatedPermissionFlags = (
    sections: {
      permissionFlags: SettingsRoleFormPermissionFlag[];
      selectedUniversalIdentifiers: string[] | undefined;
    }[],
  ) => {
    const updatedSections = sections.flatMap(
      ({ permissionFlags, selectedUniversalIdentifiers }) =>
        isDefined(selectedUniversalIdentifiers)
          ? [{ permissionFlags, selectedUniversalIdentifiers }]
          : [],
    );

    if (updatedSections.length === 0) {
      return undefined;
    }

    const updatedUniversalIdentifiers = updatedSections.flatMap(
      ({ permissionFlags }) =>
        permissionFlags.map(({ universalIdentifier }) => universalIdentifier),
    );
    const selectedUniversalIdentifiers = updatedSections.flatMap(
      ({ selectedUniversalIdentifiers }) => selectedUniversalIdentifiers,
    );

    return [
      ...currentPermissionFlags.filter(
        ({ permissionFlagUniversalIdentifier }) =>
          !updatedUniversalIdentifiers.includes(
            permissionFlagUniversalIdentifier,
          ) ||
          selectedUniversalIdentifiers.includes(
            permissionFlagUniversalIdentifier,
          ),
      ),
      ...updatedUniversalIdentifiers
        .filter(
          (universalIdentifier) =>
            selectedUniversalIdentifiers.includes(universalIdentifier) &&
            !isGranted(universalIdentifier),
        )
        .map((permissionFlagUniversalIdentifier) => ({
          id: v4(),
          permissionFlagUniversalIdentifier,
          roleId: role.id,
        })),
    ];
  };

  // the workspace's own app is always on for a role, so only installed apps are chosen
  const roleSetApplications = applications.filter(
    ({ kind }) => kind === 'installed',
  );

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

    const roleWithDefault = {
      ...role,
      canAccessAllApplications:
        canAccessAllApplications ?? role.canAccessAllApplications,
    };

    const updatedRole = isDefined(usableApplicationIds)
      ? roleSetApplications.reduce((currentRole, application) => {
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
        }, roleWithDefault)
      : roleWithDefault;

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
        settingsPages: getGrantedPermissionFlagUniversalIdentifiers(
          settingsPagePermissionFlags,
        ),
        hasAllActions: role.canAccessAllTools,
        actions: getGrantedPermissionFlagUniversalIdentifiers(
          actionPermissionFlags,
        ),
        usableApplicationIds: roleSetApplications
          .filter(
            (application) =>
              getRoleApplicationAccess({ role, application })
                .canAccessApplication,
          )
          .map(({ id }) => id),
      },
      settingsPagePermissionFlags,
      actionPermissionFlags,
      applications: roleSetApplications,
      canSwitchAllSettingsPagesAccess: shouldShowAllAccessSwitch({
        role,
        hasAllAccess: role.canUpdateAllSettings,
      }),
      canSwitchAllActionsAccess: shouldShowAllAccessSwitch({
        role,
        hasAllAccess: role.canAccessAllTools,
      }),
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
      const permissionFlags = getUpdatedPermissionFlags([
        {
          permissionFlags: settingsPagePermissionFlags,
          selectedUniversalIdentifiers: settingsPages,
        },
        {
          permissionFlags: actionPermissionFlags,
          selectedUniversalIdentifiers: actions,
        },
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
        ...(isDefined(hasAllSettingsPages) && {
          canUpdateAllSettings: hasAllSettingsPages,
        }),
        ...(isDefined(hasAllActions) && {
          canAccessAllTools: hasAllActions,
        }),
        ...(isDefined(permissionFlags) && { permissionFlags }),
        ...applicationsUpdate,
      });
    },
  });
};
