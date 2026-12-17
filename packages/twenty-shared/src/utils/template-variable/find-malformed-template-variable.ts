import { isDefined } from '@/utils/validation/isDefined';

import { findMalformedTemplateVariableRanges } from './find-malformed-template-variable-ranges';

export const findMalformedTemplateVariable = (
  template: string,
): string | undefined => {
  const [firstMalformedRange] = findMalformedTemplateVariableRanges(template);

  if (!isDefined(firstMalformedRange)) {
    return undefined;
  }

  return template.slice(
    firstMalformedRange.startOffset,
    firstMalformedRange.endOffset,
  );
};
