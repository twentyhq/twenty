import { isDefined } from '@/utils/validation/isDefined';

import { parseTemplateVariableWithFallback } from './parse-template-variable-with-fallback';
import { TEMPLATE_VARIABLE_PATTERN } from './template-variable-pattern';

const UNCLOSED_OR_INVALID_TEMPLATE_VARIABLE_PATTERN = /{{[\s\S]*?(?:}}|$)/g;

export const findMalformedTemplateVariableRanges = (template: string) => {
  const templateWithValidVariablesBlanked = template.replace(
    TEMPLATE_VARIABLE_PATTERN,
    (rawTemplateVariable) =>
      isDefined(parseTemplateVariableWithFallback(rawTemplateVariable))
        ? ' '.repeat(rawTemplateVariable.length)
        : rawTemplateVariable,
  );

  return Array.from(
    templateWithValidVariablesBlanked.matchAll(
      UNCLOSED_OR_INVALID_TEMPLATE_VARIABLE_PATTERN,
    ),
    ({ 0: malformedTemplateVariable, index }) => ({
      startOffset: index,
      endOffset: index + malformedTemplateVariable.length,
    }),
  );
};
