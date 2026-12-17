import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';

import { validateCustomDateFormat } from '@/localization/utils/validateCustomDateFormat';
import { FieldDateDisplayFormat } from '@/object-record/record-field/ui/types/FieldMetadata';
import { toTextOrNull } from '@/settings-form-ai/utils/toTextOrNull';
import { getDisplayFormatLabel } from '@/settings/data-model/fields/forms/date/utils/getDisplayFormatLabel';
import { type SettingsDateFieldForm } from '@/settings/data-model/fields/forms/types/SettingsFieldTypeForms';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';

export const SETTINGS_DATE_FIELD_FORM_DEFINITION = {
  displayFormat: {
    label: msg`Display Format`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      description: doNotTranslate('CUSTOM also needs customUnicodeDateFormat.'),
      getOptions: () =>
        Object.values(FieldDateDisplayFormat).map((displayFormat) => ({
          value: displayFormat,
          label: getDisplayFormatLabel(displayFormat),
        })),
      toAiValue: (displayFormat) =>
        displayFormat ?? FieldDateDisplayFormat.USER_SETTINGS,
      fromAiValue: (aiValue) =>
        Object.values(FieldDateDisplayFormat).find(
          (displayFormat) => displayFormat === aiValue,
        ),
    },
  },
  customUnicodeDateFormat: {
    label: msg`Date format`,
    ai: {
      type: 'TEXT',
      isNullable: false,
      description: doNotTranslate(
        'A date-fns format such as d-MMM-y, used when the display format is CUSTOM.',
      ),
      toAiValue: toTextOrNull,
      fromAiValue: (dateFormat) =>
        isNonEmptyString(dateFormat) && validateCustomDateFormat(dateFormat)
          ? dateFormat
          : undefined,
    },
  },
} as const satisfies SettingsFormDefinition<SettingsDateFieldForm>;
