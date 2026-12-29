import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { type StepFilterConversionEvent } from '@/workflow/types/StepFilterConversionEvent';
import { type StepFilterConversionMode } from '@/workflow/types/StepFilterConversionMode';
import { resolveStepFilterOperand } from '@/workflow/step-filter-expression/internal/resolveStepFilterOperand';
import { toLiteralNode } from '@/workflow/step-filter-expression/internal/toLiteralNode';
import { type StepFilterValue } from '@/workflow/step-filter-expression/internal/StepFilterValue';
import { isDefined } from '@/utils/validation/isDefined';
import { CAPTURE_ALL_VARIABLE_TAG_INNER_REGEX } from '@/workflow/constants/CaptureAllVariableTagInnerRegex';

export const parseStepFilterValue = ({
  value,
  fields,
  event,
  mode,
}: {
  value: string;
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
  mode: StepFilterConversionMode;
}): StepFilterValue => {
  const variableTags = [
    ...value.matchAll(CAPTURE_ALL_VARIABLE_TAG_INNER_REGEX),
  ];
  const [firstVariableTag] = variableTags;

  if (!isDefined(firstVariableTag)) {
    return { kind: 'LITERAL', text: value };
  }

  const toOperand = (variableTag: RegExpMatchArray) =>
    resolveStepFilterOperand({
      variablePath: (variableTag[1] ?? '').trim(),
      fields,
      event,
      mode,
    });

  if (variableTags.length === 1 && firstVariableTag[0] === value) {
    return {
      kind: 'VARIABLE',
      operand: toOperand(firstVariableTag),
      isNullable: true,
    };
  }

  const parts: ExpressionNode[] = [];
  let textStart = 0;

  for (const variableTag of variableTags) {
    const tagStart = variableTag.index ?? 0;

    if (tagStart > textStart) {
      parts.push(toLiteralNode(value.slice(textStart, tagStart)));
    }

    parts.push(toOperand(variableTag).node);
    textStart = tagStart + variableTag[0].length;
  }

  if (textStart < value.length) {
    parts.push(toLiteralNode(value.slice(textStart)));
  }

  const [firstPart, ...otherParts] = parts;

  if (!isDefined(firstPart)) {
    return { kind: 'LITERAL', text: value };
  }

  const node = otherParts.reduce<ExpressionNode>(
    (left, right) => ({ type: 'CONCATENATION', left, right }),
    firstPart,
  );

  return { kind: 'VARIABLE', operand: { node }, isNullable: false };
};
