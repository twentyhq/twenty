import { msg } from '@lingui/core/macro';
import {
  EXPRESSION_CURRENT_WORKSPACE_MEMBER_ID_PATH,
  EXPRESSION_CURRENT_WORKSPACE_MEMBER_VARIABLE_NAME,
} from 'twenty-shared/constants';

import { type ValidationRuleSyntaxDefinition } from '@/validation-rules/types/ValidationRuleSyntaxDefinition';

export const FORMULA_CURRENT_WORKSPACE_MEMBER_KEYWORD_DEFINITIONS: ValidationRuleSyntaxDefinition[] =
  [
    {
      name: EXPRESSION_CURRENT_WORKSPACE_MEMBER_VARIABLE_NAME,
      signature: EXPRESSION_CURRENT_WORKSPACE_MEMBER_VARIABLE_NAME,
      description: msg`The workspace member reading the record, to compare with a relation to a member. Empty for API keys and automations. Only for formulas computed on every read.`,
    },
    {
      name: EXPRESSION_CURRENT_WORKSPACE_MEMBER_ID_PATH,
      signature: EXPRESSION_CURRENT_WORKSPACE_MEMBER_ID_PATH,
      description: msg`The ID of the workspace member reading the record. Empty for API keys and automations. Only for formulas computed on every read.`,
    },
  ];
