import { VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION } from 'twenty-shared/constants';

import { type FormFlashChatConfig } from 'src/engine/metadata-modules/ai/ai-form-flash-chat/types/form-flash-chat-config.type';

export const VALIDATION_RULE_FORM_FLASH_CHAT_CONFIG: FormFlashChatConfig = {
  registryToolNames: [
    'get_object_metadata',
    'get_field_metadata',
    'validate_validation_rule_expression',
  ],
  instructions: `The form edits a validation rule of one object: a condition its records must meet to be saved, and the message shown when they do not.

The object's own fields are in the form context. Read a related object's fields with get_object_metadata before using them in a condition.

Condition syntax:
${VALIDATION_RULE_EXPRESSION_SYNTAX_DESCRIPTION}

Check a condition with validate_validation_rule_expression before you put it in the form.`,
};
