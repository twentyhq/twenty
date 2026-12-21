import { EXPRESSION_FUNCTIONS } from 'twenty-shared/constants';
import { type ExpressionToken } from 'twenty-shared/types';
import { isDefined, tokenizeExpression } from 'twenty-shared/utils';

import { VALIDATION_RULE_KEYWORDS } from '@/validation-rules/constants/ValidationRuleKeywords';
import {
  type ValidationRuleExpressionHighlight,
  type ValidationRuleExpressionHighlightKind,
} from '@/validation-rules/types/ValidationRuleExpressionHighlight';

const VALIDATION_RULE_FUNCTION_NAMES = Object.keys(EXPRESSION_FUNCTIONS);
const VALIDATION_RULE_KEYWORD_NAMES = VALIDATION_RULE_KEYWORDS.map(
  ({ name }) => name,
);
const OPERATOR_CHARACTERS = '=!<>+-*/%?:|&';

const getHighlightKind = ({
  token,
  functionNames,
  keywordNames,
}: {
  token: Pick<ExpressionToken, 'type' | 'text'>;
  functionNames: string[];
  keywordNames: string[];
}): ValidationRuleExpressionHighlightKind | null => {
  switch (token.type) {
    case 'string':
    case 'unclosedString':
      return 'string';
    case 'number':
      return 'number';
    case 'path':
      if (functionNames.includes(token.text)) {
        return 'function';
      }

      return keywordNames.includes(token.text) ? 'keyword' : null;
    case 'symbol':
      return OPERATOR_CHARACTERS.includes(token.text) ? 'operator' : null;
    default:
      return null;
  }
};

export const computeValidationRuleExpressionHighlights = ({
  expression,
  functionNames = VALIDATION_RULE_FUNCTION_NAMES,
  keywordNames = VALIDATION_RULE_KEYWORD_NAMES,
}: {
  expression: string;
  functionNames?: string[];
  keywordNames?: string[];
}): ValidationRuleExpressionHighlight[] =>
  tokenizeExpression(expression).flatMap((token) => {
    const kind = getHighlightKind({ token, functionNames, keywordNames });

    return isDefined(kind)
      ? [{ kind, start: token.start, end: token.end }]
      : [];
  });
