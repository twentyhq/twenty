import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';
import { getRoleWithPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleWithPermissionFlags';
import { getRecordsGrantOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantOperations';
import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';
import { shouldShowAllAccessSwitch } from '@/settings/roles/role-permissions/permission-flags/utils/shouldShowAllAccessSwitch';
import { SETTINGS_ROLE_APPLICABILITY_OPTIONS } from '@/settings/roles/role-settings/constants/SettingsRoleApplicabilityOptions';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import {
  type SettingsRoleForm,
  type SettingsRoleFormPermissionFlag,
} from '@/settings/roles/role/types/SettingsRoleForm';
import { type RoleTargets } from '@/settings/roles/types/RoleWithPartialMembers';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

export const buildRoleSettingsFormAiIntegration = ({
  role,
  roleTargets,
  isNewRole,
  settingsPagePermissionFlags,
  actionPermissionFlags,
  applications,
  objectMetadataItems,
  isAiChatInboxEnabled,
  onUpdate,
}: {
  role: RoleManifest;
  roleTargets: RoleTargets;
  isNewRole: boolean;
  settingsPagePermissionFlags: SettingsRoleFormPermissionFlag[];
  actionPermissionFlags: SettingsRoleFormPermissionFlag[];
  applications: PermissionApplication[];
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'universalIdentifier' | 'labelPlural'
  >[];
  isAiChatInboxEnabled: boolean;
  onUpdate: (update: Partial<RoleManifest>) => void;
}): SettingsFormAiIntegration => {
  const getGrantedPermissionFlagUniversalIdentifiers = (
    permissionFlags: SettingsRoleFormPermissionFlag[],
  ) =>
    permissionFlags
      .map(({ universalIdentifier }) => universalIdentifier)
      .filter((universalIdentifier) =>
        role.permissionFlagUniversalIdentifiers?.includes(universalIdentifier),
      );

  const getPermissionFlagsUpdate = (
    sections: {
      permissionFlags: SettingsRoleFormPermissionFlag[];
      selectedUniversalIdentifiers: string[] | undefined;
    }[],
  ): Pick<RoleManifest, 'permissionFlagUniversalIdentifiers'> => {
    const updatedSections = sections.filter(
      ({ selectedUniversalIdentifiers }) =>
        isDefined(selectedUniversalIdentifiers),
    );

    if (updatedSections.length === 0) {
      return {};
    }

    const { permissionFlagUniversalIdentifiers } = getRoleWithPermissionFlags({
      role,
      changeableUniversalIdentifiers: updatedSections.flatMap(
        ({ permissionFlags }) =>
          permissionFlags.map(({ universalIdentifier }) => universalIdentifier),
      ),
      grantedUniversalIdentifiers: updatedSections.flatMap(
        ({ selectedUniversalIdentifiers = [] }) => selectedUniversalIdentifiers,
      ),
    });

    return { permissionFlagUniversalIdentifiers };
  };

  const getApplicationsUpdate = ({
    canAccessAllApplications,
    usableApplicationIds,
  }: Pick<
    Partial<SettingsRoleForm['values']>,
    'canAccessAllApplications' | 'usableApplicationIds'
  >): Pick<
    RoleManifest,
    'canAccessAllApplications' | 'applicationPermissions'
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
      ? applications.reduce<RoleManifest>((currentRole, application) => {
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
      applicationPermissions: updatedRole.applicationPermissions,
    };
  };

  return buildSettingsFormAiIntegration<SettingsRoleForm>({
    definition: SETTINGS_ROLE_FORM_DEFINITION,
    form: {
      values: {
        label: role.label,
        icon: role.icon,
        description: role.description,
        canAccessAllApplications: role.canAccessAllApplications ?? false,
        canAccessAllInboxChannels: role.canAccessAllInboxChannels ?? false,
        assignableTo: SETTINGS_ROLE_APPLICABILITY_OPTIONS.map(
          ({ key }) => key,
        ).filter((key) => role[key]),
        recordPermissions: getObjectOperations({ role }),
        hasAllSettingsPages: role.canUpdateAllSettings ?? false,
        settingsPages: getGrantedPermissionFlagUniversalIdentifiers(
          settingsPagePermissionFlags,
        ),
        hasAllActions: role.canAccessAllTools ?? false,
        actions: getGrantedPermissionFlagUniversalIdentifiers(
          actionPermissionFlags,
        ),
        usableApplicationIds: applications
          .filter(
            (application) =>
              getRoleApplicationAccess({ role, application })
                .canAccessApplication,
          )
          .map(({ id }) => id),
      },
      settingsPagePermissionFlags,
      actionPermissionFlags,
      applications,
      canSwitchAllSettingsPagesAccess: shouldShowAllAccessSwitch({
        role,
        hasAllAccess: role.canUpdateAllSettings ?? false,
      }),
      canSwitchAllActionsAccess: shouldShowAllAccessSwitch({
        role,
        hasAllAccess: role.canAccessAllTools ?? false,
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
        workspaceMembers: roleTargets.workspaceMembers.length,
        agents: roleTargets.agents.length,
        apiKeys: roleTargets.apiKeys.length,
      },
      objectsWithOwnAccess: objectMetadataItems
        .filter(({ universalIdentifier: objectUniversalIdentifier }) =>
          hasObjectPermissionOverride({ role, objectUniversalIdentifier }),
        )
        .map(
          ({
            universalIdentifier: objectUniversalIdentifier,
            labelPlural,
          }) => ({
            object: labelPlural,
            allRecords: getObjectOperations({
              role,
              objectUniversalIdentifier,
            }),
            someRecords: (
              getObjectRecordsPermissions({ role, objectUniversalIdentifier })
                ?.rowLevelRecordsPermissions ?? []
            ).map((rule) => getRecordsGrantOperations({ recordsGrant: rule })),
          }),
        ),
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
      const permissionFlagsUpdate = getPermissionFlagsUpdate([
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
        ...(isDefined(recordPermissions) && {
          recordsPermissions: getRecordsGrantWithOperations({
            recordsGrant: role.recordsPermissions,
            operations: recordPermissions,
          }),
        }),
        ...(isDefined(hasAllSettingsPages) && {
          canUpdateAllSettings: hasAllSettingsPages,
        }),
        ...(isDefined(hasAllActions) && {
          canAccessAllTools: hasAllActions,
        }),
        ...permissionFlagsUpdate,
        ...applicationsUpdate,
      });
    },
  });
};
