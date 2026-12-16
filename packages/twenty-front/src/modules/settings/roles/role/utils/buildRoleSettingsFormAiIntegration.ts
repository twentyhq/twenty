import { i18n } from '@lingui/core';
import { t } from '@lingui/core/macro';
import { isNonEmptyString, isString, isUndefined } from '@sniptt/guards';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
  type SettingsFormAiValue,
} from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { v4 } from 'uuid';

import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectLevelPermissionToRoleObjectPermissionMapping';
import { SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getObjectOperationsWithReadDependency } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsWithReadDependency';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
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
  onUpdate,
}: {
  role: RoleWithPartialMembers;
  isNewRole: boolean;
  layoutPermissionFlags: PermissionFlagConfig[];
  logicPermissionFlags: PermissionFlagConfig[];
  onUpdate: (update: Partial<RoleWithPartialMembers>) => void;
}): SettingsFormAiIntegration => {
  const currentPermissionFlags = role.permissionFlags ?? [];

  const getGrantedPermissionFlagKeys = (
    permissionFlags: PermissionFlagConfig[],
  ) =>
    permissionFlags
      .map(({ key }) => key)
      .filter((key) => currentPermissionFlags.some(({ flag }) => flag === key));

  const getUpdatedPermissionFlags = (update: SettingsFormAiForm['values']) => {
    const updatedSections = [
      {
        permissionFlags: layoutPermissionFlags,
        selectedKeys: toSelectedValues(update.layoutPermissions),
      },
      {
        permissionFlags: logicPermissionFlags,
        selectedKeys: toSelectedValues(update.logicPermissions),
      },
    ].flatMap(({ permissionFlags, selectedKeys }) =>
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
          'What the role can do with the records of every object.',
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
      getAllAccessEditableField({
        name: 'hasAllLayoutPermissions',
        label: t`Layout All Access`,
      }),
      getPermissionFlagsEditableField({
        name: 'layoutPermissions',
        label: t`Layout permissions`,
        permissionFlags: layoutPermissionFlags,
      }),
      getAllAccessEditableField({
        name: 'hasAllLogicPermissions',
        label: t`Logic All Access`,
      }),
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
      hasAllLayoutPermissions: String(role.canUpdateAllSettings),
      layoutPermissions: getGrantedPermissionFlagKeys(layoutPermissionFlags),
      hasAllLogicPermissions: String(role.canAccessAllTools),
      logicPermissions: getGrantedPermissionFlagKeys(logicPermissionFlags),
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
    },
    onUpdate: (update) => {
      const assignableTo = toSelectedValues(update.assignableTo);
      const selectedOperations = toSelectedValues(update.recordPermissions);
      const canUpdateAllSettings = toBoolean(update.hasAllLayoutPermissions);
      const canAccessAllTools = toBoolean(update.hasAllLogicPermissions);
      const permissionFlags = getUpdatedPermissionFlags(update);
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
        ...(isDefined(assignableTo) && {
          canBeAssignedToUsers: assignableTo.includes('canBeAssignedToUsers'),
          canBeAssignedToAgents: assignableTo.includes('canBeAssignedToAgents'),
          canBeAssignedToApiKeys: assignableTo.includes(
            'canBeAssignedToApiKeys',
          ),
        }),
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
        ...(isDefined(canUpdateAllSettings) && { canUpdateAllSettings }),
        ...(isDefined(canAccessAllTools) && { canAccessAllTools }),
        ...(isDefined(permissionFlags) && { permissionFlags }),
      });
    },
  };
};
