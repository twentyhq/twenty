import { isBoolean, isNumber, isString } from '@sniptt/guards';
import { type Temporal } from 'temporal-polyfill';

import { EXPRESSION_NOW_VARIABLE_NAME } from '@/constants/ExpressionNowVariableName';
import { RATING_VALUES } from '@/constants/RatingValues';
import { STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND } from '@/workflow/constants/StepFilterEmptinessOperandByOperand';
import { type ExpressionComparisonOperator } from '@/expression/types/ExpressionComparisonOperator';
import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { compositeTypeDefinitions } from '@/types/composite-types/composite-type-definitions';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { CustomError } from '@/utils/errors/CustomError';
import { parseToInstantOrThrow } from '@/utils/date/parseToInstantOrThrow';
import { dateRangeFilterValueSchema } from '@/utils/filter/utils/validation-schemas/dateRangeFilterValueSchema';
import { parseJson } from '@/utils/parseJson';
import { safeParseRelativeDateFilterJsonStringified } from '@/utils/safeParseRelativeDateFilterJsonStringified';
import {
  toComparisonNode,
  toFunctionCallNode,
  toGroupNode,
  toInListNode,
  toLiteralNode,
  toNegatedNode,
} from '@/workflow/step-filter-expression/internal/stepFilterExpressionNodes';
import { type StepFilterOperand } from '@/workflow/step-filter-expression/internal/StepFilterOperand';
import { type StepFilterValue } from '@/workflow/step-filter-expression/internal/StepFilterValue';
import { throwStepFilterConversionError } from '@/workflow/step-filter-expression/internal/throwStepFilterConversionError';
import { isDefined } from '@/utils/validation/isDefined';

type StepFilterCondition = {
  type: string;
  subFieldName?: string;
  operand: ViewFilterOperand;
  left: StepFilterOperand;
  value: StepFilterValue;
  // Set when the operand is the positive form of the filter's own, whose result gets negated
  isNegated?: boolean;
};

const NEGATED_OPERANDS: Partial<Record<ViewFilterOperand, ViewFilterOperand>> =
  {
    [ViewFilterOperand.IS_NOT]: ViewFilterOperand.IS,
    [ViewFilterOperand.IS_NOT_EMPTY]: ViewFilterOperand.IS_EMPTY,
    [ViewFilterOperand.DOES_NOT_CONTAIN]: ViewFilterOperand.CONTAINS,
  };

const COMPARISON_OPERATOR_BY_OPERAND: Partial<
  Record<ViewFilterOperand, ExpressionComparisonOperator>
> = {
  [ViewFilterOperand.GREATER_THAN_OR_EQUAL]: 'GREATER_THAN_OR_EQUAL',
  [ViewFilterOperand.LESS_THAN_OR_EQUAL]: 'LESS_THAN_OR_EQUAL',
  [ViewFilterOperand.IS_BEFORE]: 'LESS_THAN',
  [ViewFilterOperand.IS_AFTER]: 'GREATER_THAN',
};

// Lists and composite values, which two reads never share and an equality cannot compare
const FIELD_TYPES_WITHOUT_EQUALITY: FieldMetadataType[] = [
  FieldMetadataType.MULTI_SELECT,
  FieldMetadataType.ARRAY,
  FieldMetadataType.RAW_JSON,
  FieldMetadataType.FILES,
  ...compositeTypeDefinitions.keys(),
];

const NEVER = toLiteralNode(false);

const throwUnsupportedOperand = ({ type, operand }: StepFilterCondition) =>
  throwStepFilterConversionError(
    'UNSUPPORTED_OPERAND',
    `"${operand}" is not a comparison a "${type}" filter can make`,
  );

const throwUnsupportedValue = (message: string) =>
  throwStepFilterConversionError('UNSUPPORTED_VALUE', message);

const isEmptyNode = (node: ExpressionNode) =>
  toFunctionCallNode('isEmpty', node);

const isDefinedNode = (node: ExpressionNode) =>
  toFunctionCallNode('isDefined', node);

const toDefinednessNode = ({ node, definednessNode }: StepFilterOperand) =>
  definednessNode ?? node;

const toValueNode = (value: StepFilterValue): ExpressionNode => {
  if (value.kind === 'LITERAL') {
    return toLiteralNode(value.text);
  }

  const { node, fieldType } = value.operand;

  return isDefined(fieldType) &&
    FIELD_TYPES_WITHOUT_EQUALITY.includes(fieldType)
    ? throwUnsupportedValue('A list or a composite value cannot be compared to')
    : node;
};

const toEqualityNode = ({ left, value }: StepFilterCondition) =>
  toComparisonNode(left.node, 'EQUAL', toValueNode(value));

const parseList = (text: string): unknown[] | undefined => {
  const items = parseJson<unknown>(text);

  return Array.isArray(items) ? items : undefined;
};

const parseTextList = (text: string): string[] | undefined => {
  const items = parseList(text);

  if (!isDefined(items)) {
    return undefined;
  }

  return items.every(isString)
    ? items
    : throwUnsupportedValue('A list of values that are not texts');
};

const toNumberNode = (value: StepFilterValue): ExpressionNode | undefined => {
  if (value.kind === 'VARIABLE') {
    return { type: 'UNARY', operator: 'PLUS', operand: toValueNode(value) };
  }

  const number = Number(value.text);

  if (Number.isNaN(number)) {
    return undefined;
  }

  return Number.isFinite(number)
    ? toLiteralNode(number)
    : throwUnsupportedValue('An infinite number');
};

const buildNumberCondition = (condition: StepFilterCondition) => {
  const { operand, left, value } = condition;
  const isNumber = left.fieldType === FieldMetadataType.NUMBER;
  const comparisonOperator = COMPARISON_OPERATOR_BY_OPERAND[operand];

  if (operand === ViewFilterOperand.IS_EMPTY) {
    return isEmptyNode(left.node);
  }

  if (
    operand !== ViewFilterOperand.IS &&
    (!isDefined(comparisonOperator) ||
      operand === ViewFilterOperand.IS_BEFORE ||
      operand === ViewFilterOperand.IS_AFTER)
  ) {
    return throwUnsupportedOperand(condition);
  }

  const numberNode = toNumberNode(value);

  if (!isDefined(numberNode)) {
    return NEVER;
  }

  if (isDefined(comparisonOperator)) {
    const comparisonNode = toComparisonNode(
      left.node,
      comparisonOperator,
      numberNode,
    );

    // An ordering already fails on nothing, and reads a text as its number, but takes an empty text for zero
    return isNumber
      ? comparisonNode
      : toGroupNode('AND', [
          toNegatedNode(isEmptyNode(left.node)),
          comparisonNode,
        ]);
  }

  return isNumber
    ? toComparisonNode(left.node, 'EQUAL', numberNode)
    : toGroupNode('AND', [
        toNegatedNode(isEmptyNode(left.node)),
        toComparisonNode(
          { type: 'UNARY', operator: 'PLUS', operand: left.node },
          'EQUAL',
          numberNode,
        ),
      ]);
};

const parseInstant = (text: string): Temporal.Instant | undefined => {
  try {
    return parseToInstantOrThrow(text);
  } catch {
    return undefined;
  }
};

const toUtcDateText = (instant: Temporal.Instant) =>
  instant.toZonedDateTimeISO('UTC').toPlainDate().toString();

const isUtcMidnight = (instant: Temporal.Instant) =>
  instant.toZonedDateTimeISO('UTC').startOfDay().toInstant().equals(instant);

const buildDateOrderingCondition = ({
  condition: { type, left, value },
  comparisonOperator,
}: {
  condition: StepFilterCondition;
  comparisonOperator: ExpressionComparisonOperator;
}) => {
  if (value.kind === 'VARIABLE') {
    return toComparisonNode(left.node, comparisonOperator, toValueNode(value));
  }

  const instant = parseInstant(value.text);

  if (!isDefined(instant)) {
    return NEVER;
  }

  if (type !== FieldMetadataType.DATE) {
    return toComparisonNode(
      left.node,
      comparisonOperator,
      toLiteralNode(instant.toString()),
    );
  }

  // A date is its midnight, which comes before any later moment of the same day
  return toComparisonNode(
    left.node,
    comparisonOperator === 'LESS_THAN' && !isUtcMidnight(instant)
      ? 'LESS_THAN_OR_EQUAL'
      : comparisonOperator,
    toLiteralNode(toUtcDateText(instant)),
  );
};

const buildRelativeDateCondition = ({ left, value }: StepFilterCondition) => {
  if (value.kind === 'VARIABLE') {
    return throwUnsupportedValue('A period read from a variable');
  }

  const relativeDateFilter = safeParseRelativeDateFilterJsonStringified(
    value.text,
  );

  if (
    !isDefined(relativeDateFilter) ||
    (relativeDateFilter.direction !== 'THIS' &&
      !isDefined(relativeDateFilter.amount))
  ) {
    return NEVER;
  }

  const { direction, amount, unit, firstDayOfTheWeek } = relativeDateFilter;

  return toFunctionCallNode(
    'isInRelativeDateRange',
    left.node,
    toLiteralNode(direction),
    toLiteralNode(amount ?? 1),
    toLiteralNode(unit),
    ...(isDefined(firstDayOfTheWeek) ? [toLiteralNode(firstDayOfTheWeek)] : []),
  );
};

const buildDateRangeCondition = ({ left, value }: StepFilterCondition) => {
  if (value.kind === 'VARIABLE') {
    return throwUnsupportedValue('A range of dates read from a variable');
  }

  const dateRange = dateRangeFilterValueSchema.safeParse(value.text);

  return dateRange.success
    ? toGroupNode('AND', [
        toComparisonNode(
          left.node,
          'GREATER_THAN_OR_EQUAL',
          toLiteralNode(dateRange.data.start.toString()),
        ),
        toComparisonNode(
          left.node,
          'LESS_THAN_OR_EQUAL',
          toLiteralNode(dateRange.data.end.toString()),
        ),
      ])
    : NEVER;
};

const buildDateCondition = (condition: StepFilterCondition) => {
  const { type, operand, left, value } = condition;
  const nowNode: ExpressionNode = {
    type: 'VARIABLE',
    path: EXPRESSION_NOW_VARIABLE_NAME,
  };

  switch (operand) {
    case ViewFilterOperand.IS_EMPTY:
      return isEmptyNode(left.node);
    case ViewFilterOperand.IS: {
      if (condition.isNegated === true) {
        return throwUnsupportedOperand(condition);
      }

      if (value.kind === 'VARIABLE') {
        return toComparisonNode(
          toFunctionCallNode('dateTrunc', left.node, toLiteralNode('DAY')),
          'EQUAL',
          toFunctionCallNode(
            'dateTrunc',
            toValueNode(value),
            toLiteralNode('DAY'),
          ),
        );
      }

      const instant = parseInstant(value.text);

      return isDefined(instant)
        ? toComparisonNode(
            left.node,
            'EQUAL',
            toLiteralNode(toUtcDateText(instant)),
          )
        : NEVER;
    }
    case ViewFilterOperand.IS_IN_PAST:
      // A date is in the past from its first moment, today included
      return toComparisonNode(
        left.node,
        type === FieldMetadataType.DATE ? 'LESS_THAN_OR_EQUAL' : 'LESS_THAN',
        nowNode,
      );
    case ViewFilterOperand.IS_IN_FUTURE:
      return toComparisonNode(left.node, 'GREATER_THAN', nowNode);
    case ViewFilterOperand.IS_TODAY:
      return toFunctionCallNode(
        'isInRelativeDateRange',
        left.node,
        toLiteralNode('THIS'),
        toLiteralNode(1),
        toLiteralNode('DAY'),
      );
    case ViewFilterOperand.IS_BEFORE:
      return buildDateOrderingCondition({
        condition,
        comparisonOperator: 'LESS_THAN',
      });
    case ViewFilterOperand.IS_AFTER:
      return buildDateOrderingCondition({
        condition,
        comparisonOperator: 'GREATER_THAN',
      });
    case ViewFilterOperand.IS_BETWEEN:
      return buildDateRangeCondition(condition);
    case ViewFilterOperand.IS_RELATIVE:
      return buildRelativeDateCondition(condition);
    default:
      return throwUnsupportedOperand(condition);
  }
};

const isTextNode = (node: ExpressionNode) =>
  toFunctionCallNode('isNonEmptyString', node);

// A text is searched for the text of an item, a list for the item itself
const buildContainsItemCondition = ({
  left,
  item,
}: {
  left: StepFilterOperand;
  item: unknown;
}): ExpressionNode => {
  if (isString(item)) {
    return toFunctionCallNode('includes', left.node, toLiteralNode(item));
  }

  // Only a list that is not a field's can hold an empty item, which no literal writes
  if (item === null && !isDefined(left.fieldType)) {
    return throwUnsupportedValue('A list holding an empty value');
  }

  return toGroupNode('OR', [
    isNumber(item) || isBoolean(item)
      ? toFunctionCallNode('includes', left.node, toLiteralNode(item))
      : NEVER,
    toGroupNode('AND', [
      isTextNode(left.node),
      toFunctionCallNode('includes', left.node, toLiteralNode(String(item))),
    ]),
  ]);
};

const buildContainsCondition = ({ left, value }: StepFilterCondition) => {
  const items = value.kind === 'LITERAL' ? parseList(value.text) : undefined;

  return isDefined(items)
    ? toGroupNode(
        'OR',
        items.map((item) => buildContainsItemCondition({ left, item })),
      )
    : toFunctionCallNode('includes', left.node, toValueNode(value));
};

// With nothing to look for, a text filter asks whether the text is empty
const buildTextContainsCondition = (condition: StepFilterCondition) => {
  const { left, value } = condition;
  const containsNode = buildContainsCondition(condition);

  if (value.kind === 'LITERAL') {
    return value.text === ''
      ? toGroupNode('OR', [isEmptyNode(left.node), containsNode])
      : containsNode;
  }

  return toGroupNode('OR', [
    containsNode,
    toGroupNode('AND', [
      isEmptyNode(value.operand.node),
      isEmptyNode(left.node),
    ]),
  ]);
};

const buildTextDoesNotContainCondition = (condition: StepFilterCondition) => {
  const { left, value } = condition;
  const containsNode = buildContainsCondition(condition);

  if (value.kind === 'LITERAL') {
    return value.text === ''
      ? toNegatedNode(isEmptyNode(left.node))
      : toNegatedNode(containsNode);
  }

  return toGroupNode('OR', [
    toGroupNode('AND', [
      isEmptyNode(value.operand.node),
      toNegatedNode(isEmptyNode(left.node)),
    ]),
    toGroupNode('AND', [
      toNegatedNode(isEmptyNode(value.operand.node)),
      toNegatedNode(containsNode),
    ]),
  ]);
};

const buildTextCondition = ({
  condition,
  hasEmptyTextEquivalent,
}: {
  condition: StepFilterCondition;
  hasEmptyTextEquivalent: boolean;
}) => {
  switch (condition.operand) {
    case ViewFilterOperand.IS:
      return toEqualityNode(condition);
    case ViewFilterOperand.IS_EMPTY:
      return isEmptyNode(condition.left.node);
    case ViewFilterOperand.CONTAINS:
      if (!hasEmptyTextEquivalent) {
        return buildContainsCondition(condition);
      }

      // Negated back by the caller: not containing is not the opposite of containing when the text is empty
      return condition.isNegated === true
        ? toNegatedNode(buildTextDoesNotContainCondition(condition))
        : buildTextContainsCondition(condition);
    default:
      return throwUnsupportedOperand(condition);
  }
};

const buildJsonCondition = (condition: StepFilterCondition) => {
  const { operand, left, value } = condition;

  switch (operand) {
    case ViewFilterOperand.CONTAINS:
      return toFunctionCallNode(
        'jsonIncludes',
        left.node,
        value.kind === 'LITERAL'
          ? toLiteralNode(value.text)
          : value.operand.node,
      );
    case ViewFilterOperand.IS_EMPTY:
      // Any JSON that holds something includes the empty text
      return toNegatedNode(
        toFunctionCallNode('jsonIncludes', left.node, toLiteralNode('')),
      );
    default:
      return throwUnsupportedOperand(condition);
  }
};

const buildSelectCondition = (condition: StepFilterCondition) => {
  const { operand, left, value } = condition;

  if (operand === ViewFilterOperand.IS_EMPTY) {
    return isEmptyNode(left.node);
  }

  if (operand !== ViewFilterOperand.IS) {
    return throwUnsupportedOperand(condition);
  }

  if (value.kind === 'VARIABLE') {
    return toEqualityNode(condition);
  }

  const parsedOptions = parseJson<unknown>(value.text);
  const options = Array.isArray(parsedOptions)
    ? parsedOptions.filter(isString)
    : [value.text];

  // The empty option stands for no option selected
  return toGroupNode('OR', [
    toInListNode(
      left.node,
      options.filter((option) => option !== ''),
    ),
    options.includes('') ? toNegatedNode(isDefinedNode(left.node)) : NEVER,
  ]);
};

const buildBooleanCondition = (condition: StepFilterCondition) => {
  const { operand, left, value } = condition;

  if (operand !== ViewFilterOperand.IS || condition.isNegated === true) {
    return throwUnsupportedOperand(condition);
  }

  if (value.kind === 'VARIABLE') {
    // The caller already keeps a variable holding nothing out of this comparison
    return toGroupNode('AND', [
      ...(isDefined(left.definednessNode)
        ? [isDefinedNode(left.definednessNode)]
        : []),
      toEqualityNode(condition),
    ]);
  }

  if (value.text !== 'true' && value.text !== 'false') {
    return toEqualityNode(condition);
  }

  const booleanNode = toComparisonNode(
    left.node,
    'EQUAL',
    toLiteralNode(value.text === 'true'),
  );

  if (left.fieldType !== FieldMetadataType.BOOLEAN) {
    return toGroupNode('OR', [booleanNode, toEqualityNode(condition)]);
  }

  // A condition reads a boolean field without value as false, which a filter on false does not match
  return value.text === 'false' && isDefined(left.definednessNode)
    ? toGroupNode('AND', [booleanNode, isDefinedNode(left.definednessNode)])
    : booleanNode;
};

const buildIdentifierCondition = (condition: StepFilterCondition) => {
  switch (condition.operand) {
    case ViewFilterOperand.IS:
      return toEqualityNode(condition);
    case ViewFilterOperand.IS_EMPTY:
      return isEmptyNode(condition.left.node);
    default:
      return throwUnsupportedOperand(condition);
  }
};

const parseRatingRank = (text: string): number | undefined => {
  const rank = Number(/^RATING_(\d+)$/.exec(text)?.[1] ?? (text || Number.NaN));

  return Number.isFinite(rank) ? rank : undefined;
};

const getRatingRank = (ratingValue: string) =>
  RATING_VALUES.findIndex((value) => value === ratingValue) + 1;

// Ratings are ordered by rank, which their values do not carry: the matching values are listed
const buildRatingCondition = (condition: StepFilterCondition) => {
  const { operand, left, value } = condition;
  const comparisonOperator = COMPARISON_OPERATOR_BY_OPERAND[operand];

  if (operand === ViewFilterOperand.IS_EMPTY) {
    return isEmptyNode(left.node);
  }

  if (
    operand !== ViewFilterOperand.IS &&
    operand !== ViewFilterOperand.GREATER_THAN_OR_EQUAL &&
    operand !== ViewFilterOperand.LESS_THAN_OR_EQUAL
  ) {
    return throwUnsupportedOperand(condition);
  }

  if (value.kind === 'VARIABLE') {
    return toComparisonNode(
      left.node,
      comparisonOperator ?? 'EQUAL',
      toValueNode(value),
    );
  }

  const rank = parseRatingRank(value.text);

  if (!isDefined(rank)) {
    return NEVER;
  }

  return toInListNode(
    left.node,
    RATING_VALUES.filter((ratingValue) => {
      const ratingRank = getRatingRank(ratingValue);

      return operand === ViewFilterOperand.IS
        ? ratingRank === rank
        : operand === ViewFilterOperand.GREATER_THAN_OR_EQUAL
          ? ratingRank >= rank
          : ratingRank <= rank;
    }),
  );
};

const buildCurrencyCodeCondition = (condition: StepFilterCondition) => {
  const { operand, left, value } = condition;

  if (operand === ViewFilterOperand.IS_EMPTY) {
    return isEmptyNode(left.node);
  }

  if (operand !== ViewFilterOperand.IS) {
    return throwUnsupportedOperand(condition);
  }

  if (value.kind === 'VARIABLE') {
    return toEqualityNode(condition);
  }

  const currencyCodes = parseTextList(value.text) ?? [value.text];

  // Every code includes the empty text, so an empty code matches them all
  return currencyCodes.includes('')
    ? toLiteralNode(true)
    : toInListNode(left.node, currencyCodes);
};

const buildUntypedCondition = (condition: StepFilterCondition) => {
  const { operand, left, value } = condition;
  const comparisonOperator = COMPARISON_OPERATOR_BY_OPERAND[operand];

  switch (operand) {
    case ViewFilterOperand.IS:
      return toFunctionCallNode('looseEquals', left.node, toValueNode(value));
    case ViewFilterOperand.IS_EMPTY:
      return isEmptyNode(left.node);
    case ViewFilterOperand.CONTAINS:
      return buildContainsCondition(condition);
    case ViewFilterOperand.GREATER_THAN_OR_EQUAL:
    case ViewFilterOperand.LESS_THAN_OR_EQUAL: {
      const numberNode = toNumberNode(value);

      return isDefined(numberNode) && isDefined(comparisonOperator)
        ? toComparisonNode(left.node, comparisonOperator, numberNode)
        : NEVER;
    }
    default:
      return throwUnsupportedOperand(condition);
  }
};

const hasTextSubField = ({ type, subFieldName }: StepFilterCondition) =>
  [...compositeTypeDefinitions.values()].some(
    (compositeType) =>
      compositeType.type === type &&
      compositeType.properties.some(
        (property) =>
          property.name === subFieldName &&
          property.type === FieldMetadataType.TEXT,
      ),
  );

const buildPositiveCondition = (
  condition: StepFilterCondition,
): ExpressionNode => {
  const { type, subFieldName } = condition;

  switch (type) {
    case FieldMetadataType.NUMBER:
    case FieldMetadataType.NUMERIC:
    case 'number':
      return buildNumberCondition(condition);
    case FieldMetadataType.DATE:
    case FieldMetadataType.DATE_TIME:
      return buildDateCondition(condition);
    case FieldMetadataType.TEXT:
      return buildTextCondition({ condition, hasEmptyTextEquivalent: true });
    case FieldMetadataType.MULTI_SELECT:
    case FieldMetadataType.ARRAY:
    case 'array':
      return buildTextCondition({ condition, hasEmptyTextEquivalent: false });
    case FieldMetadataType.FULL_NAME:
    case FieldMetadataType.EMAILS:
    case FieldMetadataType.PHONES:
    case FieldMetadataType.ADDRESS:
    case FieldMetadataType.LINKS:
      return buildTextCondition({
        condition,
        hasEmptyTextEquivalent: hasTextSubField(condition),
      });
    case FieldMetadataType.RAW_JSON:
      return buildJsonCondition(condition);
    case FieldMetadataType.SELECT:
      return buildSelectCondition(condition);
    case FieldMetadataType.BOOLEAN:
    case 'boolean':
      return buildBooleanCondition(condition);
    case FieldMetadataType.UUID:
    case FieldMetadataType.RELATION:
      return buildIdentifierCondition(condition);
    case FieldMetadataType.RATING:
      return buildRatingCondition(condition);
    case FieldMetadataType.CURRENCY:
      return subFieldName === 'currencyCode'
        ? buildCurrencyCodeCondition(condition)
        : buildNumberCondition(condition);
    case FieldMetadataType.ACTOR:
      return subFieldName === 'source'
        ? buildSelectCondition(condition)
        : subFieldName === 'workspaceMemberId'
          ? buildIdentifierCondition(condition)
          : buildTextCondition({ condition, hasEmptyTextEquivalent: true });
    default:
      return buildUntypedCondition(condition);
  }
};

const buildCondition = (condition: StepFilterCondition): ExpressionNode => {
  const negatedOperand = NEGATED_OPERANDS[condition.operand];

  return isDefined(negatedOperand)
    ? toNegatedNode(
        buildPositiveCondition({
          ...condition,
          operand: negatedOperand,
          isNegated: true,
        }),
      )
    : buildPositiveCondition(condition);
};

const buildConditionOrUndefined = (condition: StepFilterCondition) => {
  try {
    return buildCondition(condition);
  } catch (error) {
    if (error instanceof CustomError && error.code === 'UNSUPPORTED_OPERAND') {
      return undefined;
    }

    throw error;
  }
};

// One filter as the condition it stands for, each filter type keeping the way it compares
export const buildStepFilterConditionNode = (
  condition: StepFilterCondition,
): ExpressionNode => {
  const { operand, value } = condition;
  const emptinessOperand = STEP_FILTER_EMPTINESS_OPERAND_BY_OPERAND[operand];

  if (
    value.kind !== 'VARIABLE' ||
    !value.isNullable ||
    !isDefined(emptinessOperand)
  ) {
    return buildCondition(condition);
  }

  // Compared to a variable holding nothing, a filter asks for emptiness: either question may be one its type cannot ask
  const conditionNode = buildConditionOrUndefined(condition);
  const emptinessNode = buildConditionOrUndefined({
    ...condition,
    operand: emptinessOperand,
  });
  const hasValueNode = isDefinedNode(toDefinednessNode(value.operand));

  if (!isDefined(conditionNode) && !isDefined(emptinessNode)) {
    return throwUnsupportedOperand(condition);
  }

  return toGroupNode('OR', [
    toGroupNode('AND', [hasValueNode, conditionNode ?? NEVER]),
    toGroupNode('AND', [toNegatedNode(hasValueNode), emptinessNode ?? NEVER]),
  ]);
};
