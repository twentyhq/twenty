import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type InputJsonSchema } from 'twenty-shared/logic-function';
import { FieldMetadataType } from 'twenty-shared/types';

import { getAppEventPropertyFieldType } from '@/triggers/utils/getAppEventPropertyFieldType';
import { type ValidationRuleEditorField } from '@/validation-rules/types/ValidationRuleEditorField';
import { APP_EVENT_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/AppEventTrigger';

const PROPERTIES_PATH = `${EXPRESSION_EVENT_VARIABLE_NAME}.properties`;

export const buildAppEventConditionEditorFields = (appEvent: {
  label: string;
  schema: Pick<InputJsonSchema, 'properties'>;
}): ValidationRuleEditorField[] => {
  const buildField = (
    field: Pick<ValidationRuleEditorField, 'path' | 'label' | 'type'> &
      Partial<ValidationRuleEditorField>,
  ): ValidationRuleEditorField => ({
    parentLabel: null,
    iconName: 'IconVariable',
    objectLabelSingular: appEvent.label,
    objectIconName: APP_EVENT_TRIGGER.icon,
    selectOptionValues: [],
    isSystem: false,
    hasMembers: false,
    readsRelatedRecord: false,
    ...field,
  });

  // The editor only suggests a nested value once its parents are listed too
  return [
    buildField({
      path: EXPRESSION_EVENT_VARIABLE_NAME,
      label: EXPRESSION_EVENT_VARIABLE_NAME,
      type: FieldMetadataType.RAW_JSON,
      hasMembers: true,
    }),
    buildField({
      path: PROPERTIES_PATH,
      label: doNotTranslate('properties'),
      type: FieldMetadataType.RAW_JSON,
      hasMembers: true,
    }),
    ...Object.entries(appEvent.schema.properties ?? {}).map(
      ([propertyName, propertySchema]) =>
        buildField({
          path: `${PROPERTIES_PATH}.${propertyName}`,
          label: propertyName,
          type: getAppEventPropertyFieldType(propertySchema),
        }),
    ),
  ];
};
