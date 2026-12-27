import { isNonEmptyString, isString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';

import {
  type SettingsRoleForm,
  type SettingsRoleFormPermissionFlag,
} from '@/settings/roles/role/types/SettingsRoleForm';
import { type SettingsFormFieldAi } from '@/settings/types/SettingsFormDefinition';

export const getPermissionFlagsFieldAi = (
  getPermissionFlags: (
    form: SettingsRoleForm,
  ) => SettingsRoleFormPermissionFlag[],
) =>
  ({
    type: 'MULTI_SELECT',
    isNullable: false,
    description: doNotTranslate('Has no effect while its all access is on.'),
    getOptions: (form) =>
      getPermissionFlags(form).map(
        ({ universalIdentifier, label, description }) => ({
          value: universalIdentifier,
          label: [label, description].filter(isNonEmptyString).join(': '),
        }),
      ),
    toAiValue: (selectedUniversalIdentifiers) => selectedUniversalIdentifiers,
    fromAiValue: (selectedUniversalIdentifiers) =>
      Array.isArray(selectedUniversalIdentifiers)
        ? selectedUniversalIdentifiers.filter(isString)
        : undefined,
  }) as const satisfies SettingsFormFieldAi<string[], SettingsRoleForm>;
