import { isDefined } from '@/utils/validation/isDefined';

import { parseTemplateVariableWithFallback } from './parse-template-variable-with-fallback';
import { TEMPLATE_VARIABLE_PATTERN } from './template-variable-pattern';

type MalformedTemplateVariableRange = {
  startOffset: number;
  endOffset: number;
};

// Valid variables are skipped while scanning, so "{{" split around one still counts as malformed.
export const findMalformedTemplateVariableRanges = (
  template: string,
): MalformedTemplateVariableRange[] => {
  const validVariableOffsets = new Set<number>();

  for (const { 0: rawTemplateVariable, index } of template.matchAll(
    TEMPLATE_VARIABLE_PATTERN,
  )) {
    if (isDefined(parseTemplateVariableWithFallback(rawTemplateVariable))) {
      for (
        let offset = index;
        offset < index + rawTemplateVariable.length;
        offset++
      ) {
        validVariableOffsets.add(offset);
      }
    }
  }

  const ranges: MalformedTemplateVariableRange[] = [];
  let openingOffset: number | undefined;
  let firstBraceOffset: number | undefined;

  for (let offset = 0; offset < template.length; offset++) {
    if (validVariableOffsets.has(offset)) {
      continue;
    }

    const expectedBrace = isDefined(openingOffset) ? '}' : '{';

    if (template.charAt(offset) !== expectedBrace) {
      firstBraceOffset = undefined;
      continue;
    }

    if (!isDefined(firstBraceOffset)) {
      firstBraceOffset = offset;
      continue;
    }

    if (isDefined(openingOffset)) {
      ranges.push({ startOffset: openingOffset, endOffset: offset + 1 });
      openingOffset = undefined;
    } else {
      openingOffset = firstBraceOffset;
    }

    firstBraceOffset = undefined;
  }

  if (isDefined(openingOffset)) {
    ranges.push({ startOffset: openingOffset, endOffset: template.length });
  }

  return ranges;
};
