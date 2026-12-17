import { msg } from '@lingui/core/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { MAIN_COLOR_NAMES } from 'twenty-ui/theme';

import { SETTINGS_FORM_AI_BOOLEAN_FIELD } from '@/settings-form-ai/constants/SettingsFormAiBooleanField';
import { toTextOrNull } from '@/settings-form-ai/utils/toTextOrNull';
import { OBJECT_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/ObjectNameMaximumLength';
import { toObjectFormLabel } from '@/settings/data-model/objects/forms/utils/toObjectFormLabel';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';

export const SETTINGS_OBJECT_FORM_DEFINITION = {
  labelSingular: {
    label: msg`Singular`,
    ai: {
      type: 'TEXT',
      isNullable: false,
      description: doNotTranslate(
        `At most ${OBJECT_NAME_MAXIMUM_LENGTH} characters.`,
      ),
      fromAiValue: toObjectFormLabel,
    },
  },
  labelPlural: {
    label: msg`Plural`,
    ai: {
      type: 'TEXT',
      isNullable: false,
      description: doNotTranslate(
        `At most ${OBJECT_NAME_MAXIMUM_LENGTH} characters.`,
      ),
      fromAiValue: toObjectFormLabel,
    },
  },
  icon: {
    label: msg`Icon`,
    ai: { type: 'ICON', isNullable: false },
  },
  color: {
    label: msg`Color`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      description: doNotTranslate('Color of the icon.'),
      getOptions: () =>
        MAIN_COLOR_NAMES.map((color) => ({ value: color, label: color })),
      toAiValue: (color) => color ?? null,
      fromAiValue: (color) =>
        MAIN_COLOR_NAMES.find((colorName) => colorName === color),
    },
  },
  description: {
    label: msg`Description`,
    ai: {
      type: 'TEXT',
      isNullable: true,
      toAiValue: toTextOrNull,
      fromAiValue: toTextOrNull,
    },
  },
  skipNameField: {
    label: msg`Skip creating a Name field`,
    ai: {
      ...SETTINGS_FORM_AI_BOOLEAN_FIELD,
      description: doNotTranslate(
        'True only for an object whose records just link two others.',
      ),
    },
  },
  nameSingular: {
    label: msg`API Name (Singular)`,
    ai: 'NOT_FILLED',
  },
  namePlural: {
    label: msg`API Name (Plural)`,
    ai: 'NOT_FILLED',
  },
  isLabelSyncedWithName: {
    label: msg`Synchronize Objects Labels and API Names`,
    ai: 'NOT_FILLED',
  },
} as const satisfies SettingsFormDefinition<{
  values: SettingsDataModelObjectAboutFormValues;
}>;
