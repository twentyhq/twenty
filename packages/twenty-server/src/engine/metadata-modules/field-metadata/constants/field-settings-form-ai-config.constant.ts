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
  instructions: `The form defines a field on one object. Its type cannot change here. The form context has the type, the object and the object's existing fields.

The label is what people see in the app. Keep it short, in the workspace language and in the style of the object's other field labels. Its API name is the label in camelCase, and it must differ from the name of every existing field on the object, system fields included.

Pick an icon that matches what the field holds.

When the form has a formula field, the field can compute its value from other fields instead of being entered by hand. Write a formula only when the request asks for a computed value, and leave it empty otherwise.

${FORMULA_EXPRESSION_DESCRIPTION}

Formulas use the operators and functions of validation rule conditions. This guide is written for those conditions; only its syntax applies to a formula:
${VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION}

Read a related object's fields with list_objects before using them. Check a formula with validate_formula_expression before you put it in the form: pass the field type from the form context, evaluation STORED for a formula that aggregates related records, and no fieldName, since the field is new.`,
};
