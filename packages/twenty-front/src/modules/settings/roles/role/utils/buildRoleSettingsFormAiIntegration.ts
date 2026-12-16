import { i18n } from '@lingui/core';
import { t } from '@lingui/core/macro';
import { isNonEmptyString, isString, isUndefined } from '@sniptt/guards';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiValue,
} from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectLevelPermissionToRoleObjectPermissionMapping';
import { SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getObjectOperationsWithReadDependency } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsWithReadDependency';
import { getRecordsGrantOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantOperations';
import { hasObjectPermissionOverride } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectPermissionOverride';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { hasAllAccessSwitches } from '@/settings/roles/role-permissions/permission-flags/utils/hasAllAccessSwitches';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

type PermissionFlagConfig = Pick<
  SettingsRolePermissionsSettingPermission,
  'key' | 'name' | 'description'
>;

const ASSIGNABLE_TO_KEYS = [
  'canBeAssignedToUsers',
  'canBeAssignedToAgents',
  'canBeAssignedToApiKeys',
] as const;

const toSelectedValues = (value: SettingsFormAiValue | undefined) =>
  Array.isArray(value) ? value.filter(isString) : undefined;

const toBoolean = (value: SettingsFormAiValue | undefined) =>
  value === 'true' || value === 'false' ? value === 'true' : undefined;

const getAllAccessEditableField = ({
  name,
  label,
}: Pick<SettingsFormAiEditableField, 'name' | 'label'>) => ({
  name,
  label,
  type: 'SELECT' as const,
  isNullable: false,
  options: [
    { value: 'true', label: t`True` },
    { value: 'false', label: t`False` },
  ],
});

const getPermissionFlagsEditableField = ({
  name,
  label,
  permissionFlags,
}: Pick<SettingsFormAiEditableField, 'name' | 'label'> & {
  permissionFlags: PermissionFlagConfig[];
}) => ({
  name,
  label,
  description: doNotTranslate('Has no effect while its all access is on.'),
  type: 'MULTI_SELECT' as const,
  isNullable: false,
  options: permissionFlags.map(({ key, name, description }) => ({
    value: key,
    label: [name, description].filter(isNonEmptyString).join(': '),
  })),
});

export const buildRoleSettingsFormAiIntegration = ({
  role,
  isNewRole,
  layoutPermissionFlags,
  logicPermissionFlags,
  objectMetadataItems,
  isAiChatInboxEnabled,
  onUpdate,
}: {
  role: RoleWithPartialMembers;
  isNewRole: boolean;
  layoutPermissionFlags: PermissionFlagConfig[];
  logicPermissionFlags: PermissionFlagConfig[];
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
    permissionFlags: PermissionFlagConfig[];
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
      permissionFlags: PermissionFlagConfig[];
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

  return {
    formType: SettingsFormAiFormType.ROLE,
    examplePrompt: isNewRole
      ? t`What should this role be able to do?`
      : t`What should change on this role?`,
    editableFields: [
      { name: 'label', label: t`Name`, type: 'TEXT', isNullable: false },
      { name: 'icon', label: t`Icon`, type: 'ICON', isNullable: false },
      {
        name: 'description',
        label: t`Description`,
        description: doNotTranslate('One sentence on who the role is for.'),
        type: 'TEXT',
        isNullable: true,
      },
      {
        name: 'assignableTo',
        label: t`Applicability`,
        description: doNotTranslate('What the role can be assigned to.'),
        type: 'MULTI_SELECT',
        isNullable: false,
        options: [
          { value: 'canBeAssignedToUsers', label: t`Workspace members` },
          { value: 'canBeAssignedToAgents', label: t`Agents` },
          { value: 'canBeAssignedToApiKeys', label: t`API keys` },
        ],
      },
      {
        name: 'recordPermissions',
        label: t`All objects`,
        description: doNotTranslate(
          'What the role can do with the records of every object that has no access of its own.',
        ),
        type: 'MULTI_SELECT',
        isNullable: false,
        options: SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) => ({
          value: operation,
          label: i18n._(
            SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG[operation].label,
          ),
        })),
      },
      ...(canSwitchAllAccess
        ? [
            getAllAccessEditableField({
              name: 'hasAllLayoutPermissions',
              label: t`Layout All Access`,
            }),
          ]
        : []),
      getPermissionFlagsEditableField({
        name: 'layoutPermissions',
        label: t`Layout permissions`,
        permissionFlags: layoutPermissionFlags,
      }),
      ...(canSwitchAllAccess
        ? [
            getAllAccessEditableField({
              name: 'hasAllLogicPermissions',
              label: t`Logic All Access`,
            }),
          ]
        : []),
      getPermissionFlagsEditableField({
        name: 'logicPermissions',
        label: t`Logic permissions`,
        permissionFlags: logicPermissionFlags,
      }),
    ],
    values: {
      label: role.label,
      icon: role.icon ?? null,
      description: isNonEmptyString(role.description) ? role.description : null,
      assignableTo: ASSIGNABLE_TO_KEYS.filter((key) => role[key]),
      recordPermissions: SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
        (operation) =>
          role[
            SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING[
              operation
            ]
          ],
      ),
      ...(canSwitchAllAccess && {
        hasAllLayoutPermissions: String(role.canUpdateAllSettings),
        hasAllLogicPermissions: String(role.canAccessAllTools),
      }),
      layoutPermissions: getGrantedPermissionFlagKeys({
        permissionFlags: layoutPermissionFlags,
        hasAllAccess: role.canUpdateAllSettings,
      }),
      logicPermissions: getGrantedPermissionFlagKeys({
        permissionFlags: logicPermissionFlags,
        hasAllAccess: role.canAccessAllTools,
      }),
    },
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
          opensEveryInboxChannel: role.canAccessAllAgentChatChannels,
        }),
    },
    onUpdate: (update) => {
      const assignableTo = toSelectedValues(update.assignableTo);
      const selectedOperations = toSelectedValues(update.recordPermissions);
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
        permissionFlags: PermissionFlagConfig[];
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
        updatedHasAllAccess: toBoolean(update.hasAllLayoutPermissions),
        selectedKeys: toSelectedValues(update.layoutPermissions),
      });
      const logicUpdate = getSectionUpdate({
        permissionFlags: logicPermissionFlags,
        hasAllAccess: role.canAccessAllTools,
        updatedHasAllAccess: toBoolean(update.hasAllLogicPermissions),
        selectedKeys: toSelectedValues(update.logicPermissions),
      });
      const permissionFlags = getUpdatedPermissionFlags([
        layoutUpdate,
        logicUpdate,
      ]);
      const operations = isDefined(selectedOperations)
        ? getObjectOperationsWithReadDependency({
            previousOperations: [],
            nextOperations: SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
              (operation) => selectedOperations.includes(operation),
            ),
          })
        : undefined;

      onUpdate({
        ...(isString(update.label) && { label: update.label }),
        ...(isString(update.icon) && { icon: update.icon }),
        ...(!isUndefined(update.description) && {
          description: isString(update.description) ? update.description : '',
        }),
        ...applicability,
        ...(isDefined(operations) && {
          canReadAllObjectRecords: operations.includes('canReadObjectRecords'),
          canUpdateAllObjectRecords: operations.includes(
            'canUpdateObjectRecords',
          ),
          canSoftDeleteAllObjectRecords: operations.includes(
            'canSoftDeleteObjectRecords',
          ),
          canDestroyAllObjectRecords: operations.includes(
            'canDestroyObjectRecords',
          ),
        }),
        ...(isDefined(layoutUpdate.hasAllAccess) && {
          canUpdateAllSettings: layoutUpdate.hasAllAccess,
        }),
        ...(isDefined(logicUpdate.hasAllAccess) && {
          canAccessAllTools: logicUpdate.hasAllAccess,
        }),
        ...(isDefined(permissionFlags) && { permissionFlags }),
      });
    },
  };
};
