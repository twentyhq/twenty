import { i18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';

import { SETTINGS_FORM_AI_BOOLEAN_FIELD } from '@/settings-form-ai/constants/SettingsFormAiBooleanField';
import { SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getObjectOperationsWithReadDependency } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsWithReadDependency';
import { SETTINGS_ROLE_APPLICABILITY_OPTIONS } from '@/settings/roles/role-settings/constants/SettingsRoleApplicabilityOptions';
import { type SettingsRoleForm } from '@/settings/roles/role/types/SettingsRoleForm';
import { getPermissionFlagsFieldAi } from '@/settings/roles/role/utils/getPermissionFlagsFieldAi';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';

export const SETTINGS_ROLE_FORM_DEFINITION = {
  label: {
    label: msg`Role name`,
    ai: { type: 'TEXT', isNullable: false },
  },
  icon: {
    label: msg`Icon`,
    ai: { type: 'ICON', isNullable: false },
  },
  description: {
    label: msg`Description`,
    ai: {
      type: 'TEXT',
      isNullable: true,
      description: doNotTranslate('One sentence on who the role is for.'),
    },
  },
  assignableTo: {
    label: msg`Applicability`,
    ai: {
      type: 'MULTI_SELECT',
      isNullable: false,
      description: doNotTranslate('What the role can be assigned to.'),
      getOptions: () =>
        SETTINGS_ROLE_APPLICABILITY_OPTIONS.map(({ key, label }) => ({
          value: key,
          label: i18n._(label),
        })),
      toAiValue: (selectedKeys) => selectedKeys,
      fromAiValue: (selectedKeys) =>
        Array.isArray(selectedKeys)
          ? SETTINGS_ROLE_APPLICABILITY_OPTIONS.map(({ key }) => key).filter(
              (key) => selectedKeys.includes(key),
            )
          : undefined,
    },
  },
  recordPermissions: {
    label: msg`All objects`,
    ai: {
      type: 'MULTI_SELECT',
      isNullable: false,
      description: doNotTranslate(
        'What the role can do with the records of every object that has no access of its own.',
      ),
      getOptions: () =>
        SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) => ({
          value: operation,
          label: i18n._(
            SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG[operation].label,
          ),
        })),
      toAiValue: (operations) => operations,
      fromAiValue: (operations) =>
        Array.isArray(operations)
          ? getObjectOperationsWithReadDependency({
              previousOperations: [],
              nextOperations: SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
                (operation) => operations.includes(operation),
              ),
            })
          : undefined,
    },
  },
  hasAllSettingsPages: {
    label: msg`All settings pages`,
    ai: {
      ...SETTINGS_FORM_AI_BOOLEAN_FIELD,
      isAvailable: ({ canSwitchAllSettingsPagesAccess }) =>
        canSwitchAllSettingsPagesAccess,
    },
  },
  settingsPages: {
    label: msg`Settings pages`,
    ai: getPermissionFlagsFieldAi(
      ({ settingsPagePermissionFlags }) => settingsPagePermissionFlags,
    ),
  },
  hasAllActions: {
    label: msg`All actions`,
    ai: {
      ...SETTINGS_FORM_AI_BOOLEAN_FIELD,
      isAvailable: ({ canSwitchAllActionsAccess }) => canSwitchAllActionsAccess,
    },
  },
  actions: {
    label: msg`Actions`,
    ai: getPermissionFlagsFieldAi(
      ({ actionPermissionFlags }) => actionPermissionFlags,
    ),
  },
  canAccessAllApplications: {
    label: msg`Apps installed later`,
    ai: {
      ...SETTINGS_FORM_AI_BOOLEAN_FIELD,
      description: doNotTranslate(
        'Gives apps installed from now on, with all their permissions. Apps already installed keep their access.',
      ),
    },
  },
  usableApplicationIds: {
    label: msg`Apps`,
    ai: {
      type: 'MULTI_SELECT',
      isNullable: false,
      description: doNotTranslate(
        'Installed apps the role can use. An app turned on gets all its permissions.',
      ),
      isAvailable: ({ applications }) =>
        applications.some(
          ({ isWorkspaceCustomApplication }) => !isWorkspaceCustomApplication,
        ),
      getOptions: ({ applications }) =>
        applications
          .filter(
            ({ isWorkspaceCustomApplication }) => !isWorkspaceCustomApplication,
          )
          .map(({ id, name }) => ({ value: id, label: name })),
      toAiValue: (applicationIds) => applicationIds,
      fromAiValue: (applicationIds) =>
        Array.isArray(applicationIds)
          ? applicationIds.filter(isString)
          : undefined,
    },
  },
  canAccessAllInboxChannels: {
    label: msg`All channels`,
    ai: 'NOT_FILLED',
  },
} as const satisfies SettingsFormDefinition<SettingsRoleForm>;
