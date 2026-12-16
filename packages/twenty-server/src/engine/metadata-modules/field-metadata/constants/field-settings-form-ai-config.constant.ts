import { ToolCategory } from 'twenty-shared/ai';
import { VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION } from 'twenty-shared/constants';

import { type SettingsFormAiConfig } from 'src/engine/metadata-modules/ai/ai-settings-form/types/settings-form-ai-config.type';
import { FORMULA_EXPRESSION_DESCRIPTION } from 'src/engine/metadata-modules/field-metadata/tools/constants/formula-description.constant';

export const FIELD_SETTINGS_FORM_AI_CONFIG: SettingsFormAiConfig = {
  registryToolCategories: [ToolCategory.METADATA],
  registryToolNames: [
    'list_objects',
    'list_fields',
    'validate_formula_expression',
  ],
  instructions: `The form defines a field on one object. Its type cannot change here. The form context has the type, the object and the object's other fields. It also has the name of the field when it already exists, as existingFieldName.

An existing field is in use: change only what the request asks for. Records store the value of their option, not its label, so pass back the value of each option you keep or rename. Options you leave out become inactive, and people can then delete them.

The label is what people see in the app. Keep it short, in the workspace language and in the style of the object's other field labels. Its API name is the label in camelCase, and it must differ from the name of every other field on the object, system fields included.

Pick an icon that matches what the field holds.

When the form has settings for the field type, such as a display format, decimals, a default value or a default country, keep their current values unless the request or what the field holds calls for others, such as percentage for a rate.

When the form has relation fields, the field links records of this object to records of a target object, and the relation adds an opposite field on the target object. Name each side after what it points to: with ONE_TO_MANY, this field lists target records, so its label is usually the target's plural label, and the opposite field points to one record of this object, so its label is usually this object's singular label. MANY_TO_ONE is the reverse. Read the target object's fields with list_fields: the opposite field's API name, its label in camelCase, must differ from every one of them.

When the form has a formula field, the field can compute its value from other fields instead of being entered by hand. Write a formula only when the request asks for a computed value, and leave it empty otherwise.

${FORMULA_EXPRESSION_DESCRIPTION}

Formulas use the operators and functions of validation rule conditions. This guide is written for those conditions; only its syntax applies to a formula:
${VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION}

Read a related object's fields with list_objects before using them. Check a formula with validate_formula_expression before you put it in the form: pass the field type from the form context, evaluation STORED for a formula that aggregates related records, and existingFieldName as fieldName when the form context has one.`,
};
