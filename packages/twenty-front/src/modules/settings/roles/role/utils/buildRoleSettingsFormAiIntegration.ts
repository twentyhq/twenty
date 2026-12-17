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
import { getRecordsGrantOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantOperations';
import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';
import { hasAllAccessSwitches } from '@/settings/roles/role-permissions/permission-flags/utils/hasAllAccessSwitches';
import { SETTINGS_ROLE_APPLICABILITY_OPTIONS } from '@/settings/roles/role-settings/constants/SettingsRoleApplicabilityOptions';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import {
  type SettingsRoleForm,
  type SettingsRoleFormApplication,
  type SettingsRoleFormPermissionFlag,
} from '@/settings/roles/role/types/SettingsRoleForm';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

export const buildRoleSettingsFormAiIntegration = ({
  role,
  isNewRole,
  layoutPermissionFlags,
  logicPermissionFlags,
  applications,
  objectMetadataItems,
  isAiChatInboxEnabled,
  onUpdate,
}: {
  role: RoleWithPartialMembers;
  isNewRole: boolean;
  layoutPermissionFlags: SettingsRoleFormPermissionFlag[];
  logicPermissionFlags: SettingsRoleFormPermissionFlag[];
  applications: SettingsRoleFormApplication[];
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

  return buildSettingsFormAiIntegration<SettingsRoleForm>({
    definition: SETTINGS_ROLE_FORM_DEFINITION,
    form: {
      values: {
        ...role,
        assignableTo: SETTINGS_ROLE_APPLICABILITY_OPTIONS.map(
          ({ key }) => key,
        ).filter((key) => role[key]),
        recordPermissions: getAllObjectsOperations(role),
        hasAllLayoutPermissions: role.canUpdateAllSettings,
        layoutPermissions: getGrantedPermissionFlagKeys({
          permissionFlags: layoutPermissionFlags,
          hasAllAccess: role.canUpdateAllSettings,
        }),
        hasAllLogicPermissions: role.canAccessAllTools,
        logicPermissions: getGrantedPermissionFlagKeys({
          permissionFlags: logicPermissionFlags,
          hasAllAccess: role.canAccessAllTools,
        }),
      },
      layoutPermissionFlags,
      logicPermissionFlags,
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
      hasAllLayoutPermissions,
      layoutPermissions,
      hasAllLogicPermissions,
      logicPermissions,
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

      const layoutUpdate = getSectionUpdate({
        permissionFlags: layoutPermissionFlags,
        hasAllAccess: role.canUpdateAllSettings,
        updatedHasAllAccess: hasAllLayoutPermissions,
        selectedKeys: layoutPermissions,
      });
      const logicUpdate = getSectionUpdate({
        permissionFlags: logicPermissionFlags,
        hasAllAccess: role.canAccessAllTools,
        updatedHasAllAccess: hasAllLogicPermissions,
        selectedKeys: logicPermissions,
      });
      const permissionFlags = getUpdatedPermissionFlags([
        layoutUpdate,
        logicUpdate,
      ]);

      onUpdate({
        ...roleUpdate,
        ...applicability,
        ...(isDefined(recordPermissions) &&
          getAllObjectsPermissions(recordPermissions)),
        ...(isDefined(layoutUpdate.hasAllAccess) && {
          canUpdateAllSettings: layoutUpdate.hasAllAccess,
        }),
        ...(isDefined(logicUpdate.hasAllAccess) && {
          canAccessAllTools: logicUpdate.hasAllAccess,
        }),
        ...(isDefined(permissionFlags) && { permissionFlags }),
      });
    },
  });
};
