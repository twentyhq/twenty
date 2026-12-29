import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { type InputJsonSchema } from 'twenty-shared/logic-function';
import { FieldMetadataType } from 'twenty-shared/types';

import { type ValidationRuleEditorField } from '@/validation-rules/types/ValidationRuleEditorField';
import { APP_EVENT_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/AppEventTrigger';

export const buildAppEventConditionEditorFields = (appEvent: {
  label: string;
  schema: Pick<InputJsonSchema, 'properties'>;
}): ValidationRuleEditorField[] =>
  Object.keys(appEvent.schema.properties ?? {}).map((propertyName) => ({
    path: `${EXPRESSION_EVENT_VARIABLE_NAME}.properties.${propertyName}`,
    label: propertyName,
    parentLabel: null,
    iconName: 'IconVariable',
    type: FieldMetadataType.TEXT,
    objectLabelSingular: appEvent.label,
    objectIconName: APP_EVENT_TRIGGER.icon,
    selectOptionValues: [],
    isSystem: false,
    hasMembers: false,
    readsRelatedRecord: false,
  }));
