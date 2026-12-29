import { isBoolean, isNumber, isString } from '@sniptt/guards';

import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { type StepFilterConversionEvent } from '@/workflow/types/StepFilterConversionEvent';
import { type StepFilterConversionFailure } from '@/workflow/types/StepFilterConversionFailure';
import { type StepFilterConversionMode } from '@/workflow/types/StepFilterConversionMode';
import { type StepFilterOperand } from '@/workflow/step-filter-expression/internal/StepFilterOperand';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import {
  type StepFilterGroup,
  type StepFilterWithPotentiallyDeprecatedOperand,
} from '@/types/StepFilters';
import { type StepFiltersToExpressionNodeConversion } from '@/workflow/types/StepFiltersToExpressionNodeConversion';
import { CustomError } from '@/utils/errors/CustomError';
import { convertViewFilterOperandToCoreOperand } from '@/utils/filter/utils/convert-view-filter-operand-to-core-operand.util';
import { buildStepFilterConditionNode } from '@/workflow/step-filter-expression/internal/buildStepFilterConditionNode';
import { parseStepFilterValue } from '@/workflow/step-filter-expression/internal/parseStepFilterValue';
import { toGroupNode } from '@/workflow/step-filter-expression/internal/toGroupNode';
import { toLiteralNode } from '@/workflow/step-filter-expression/internal/toLiteralNode';
import { throwStepFilterConversionError } from '@/workflow/step-filter-expression/internal/throwStepFilterConversionError';
import { isDefined } from '@/utils/validation/isDefined';

type StepFilterNodeConversion =
  | { node: ExpressionNode }
  | { failure: StepFilterConversionFailure };

const FAILURE_REASONS: StepFilterConversionFailure['reason'][] = [
  'INVALID_FILTER_GROUPS',
  'UNSUPPORTED_OPERAND',
  'UNSUPPORTED_LEFT_VALUE',
  'UNSUPPORTED_VALUE',
  'UNSUPPORTED_VARIABLE',
  'UNKNOWN_FIELD',
  'UNSUPPORTED_FIELD_PATH',
];

const TYPES_READING_VALUES_AS_TEXT = ['DATE', 'DATE_TIME', 'RAW_JSON'];
const TYPES_READING_NUMBERS_AS_TEXT = ['NUMBER', 'NUMERIC', 'number', 'RATING'];
const TYPES_READING_BOOLEANS_AS_TEXT = ['BOOLEAN', 'boolean'];
const OPERANDS_WITHOUT_VALUE = [
  ViewFilterOperand.IS_EMPTY,
  ViewFilterOperand.IS_NOT_EMPTY,
  ViewFilterOperand.IS_IN_PAST,
  ViewFilterOperand.IS_IN_FUTURE,
  ViewFilterOperand.IS_TODAY,
];

const isValueReadAsText = ({
  type,
  value,
  compositeFieldSubFieldName,
}: Pick<
  StepFilterWithPotentiallyDeprecatedOperand,
  'type' | 'compositeFieldSubFieldName'
> & { value: unknown }): boolean => {
  if (isBoolean(value)) {
    return [
      ...TYPES_READING_VALUES_AS_TEXT,
      ...TYPES_READING_BOOLEANS_AS_TEXT,
    ].includes(type);
  }

  if (!isNumber(value)) {
    return false;
  }

  if (type === 'CURRENCY') {
    return compositeFieldSubFieldName !== 'currencyCode';
  }

  return [
    ...TYPES_READING_VALUES_AS_TEXT,
    ...TYPES_READING_NUMBERS_AS_TEXT,
  ].includes(type);
};

const readValueTextOrThrow = ({
  stepFilter: { type, value, compositeFieldSubFieldName },
  operand,
  mode,
}: {
  stepFilter: Pick<
    StepFilterWithPotentiallyDeprecatedOperand,
    'type' | 'compositeFieldSubFieldName'
  > & { value: unknown };
  operand: ViewFilterOperand;
  mode: StepFilterConversionMode;
}): string => {
  if (isString(value)) {
    return value;
  }

  if (mode === 'AS_WORKFLOW_FILTERS_READ') {
    if (OPERANDS_WITHOUT_VALUE.includes(operand)) {
      return '';
    }

    if (isValueReadAsText({ type, value, compositeFieldSubFieldName })) {
      return String(value);
    }
  }

  return throwStepFilterConversionError({
    reason: 'UNSUPPORTED_VALUE',
    message: 'The value is not a text',
  });
};

const TYPES_PARSING_THE_FILTERED_VALUE = ['DATE', 'DATE_TIME', 'RATING'];

// The emptiness of a date is read without parsing it, unlike its other comparisons and unlike a rating
const isFilteredTextParsed = ({
  type,
  operand,
}: {
  type: string;
  operand: ViewFilterOperand;
}): boolean =>
  TYPES_PARSING_THE_FILTERED_VALUE.includes(type) &&
  (type === 'RATING' ||
    (operand !== ViewFilterOperand.IS_EMPTY &&
      operand !== ViewFilterOperand.IS_NOT_EMPTY));

const readLeftOperandOrThrow = ({
  stepFilter: { stepOutputKey, type },
  operand,
  fields,
  event,
  mode,
}: {
  stepFilter: Pick<StepFilterWithPotentiallyDeprecatedOperand, 'type'> & {
    stepOutputKey: unknown;
  };
  operand: ViewFilterOperand;
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
  mode: StepFilterConversionMode;
}): StepFilterOperand => {
  const left = isString(stepOutputKey)
    ? parseStepFilterValue({ value: stepOutputKey, fields, event, mode })
    : undefined;

  if (left?.kind === 'VARIABLE' && left.isNullable) {
    return left.operand;
  }

  if (
    left?.kind === 'LITERAL' &&
    mode === 'AS_WORKFLOW_FILTERS_READ' &&
    !isFilteredTextParsed({ type, operand })
  ) {
    return { node: toLiteralNode(left.text) };
  }

  return throwStepFilterConversionError({
    reason: 'UNSUPPORTED_LEFT_VALUE',
    message: 'The filtered value is not a variable of the trigger',
  });
};

const convertStepFilter = ({
  stepFilter,
  fields,
  event,
  mode,
}: {
  stepFilter: StepFilterWithPotentiallyDeprecatedOperand;
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
  mode: StepFilterConversionMode;
}): StepFilterNodeConversion => {
  try {
    const operand = convertViewFilterOperandToCoreOperand(stepFilter.operand);

    return {
      node: buildStepFilterConditionNode({
        type: stepFilter.type,
        subFieldName: stepFilter.compositeFieldSubFieldName,
        operand,
        left: readLeftOperandOrThrow({
          stepFilter,
          operand,
          fields,
          event,
          mode,
        }),
        value: parseStepFilterValue({
          value: readValueTextOrThrow({ stepFilter, operand, mode }),
          fields,
          event,
          mode,
        }),
      }),
    };
  } catch (error) {
    const reason = FAILURE_REASONS.find(
      (failureReason) =>
        error instanceof CustomError && error.code === failureReason,
    );

    if (!isDefined(reason) || !(error instanceof Error)) {
      throw error;
    }

    return {
      failure: { stepFilterId: stepFilter.id, reason, message: error.message },
    };
  }
};

const findFilterGroupFailure = ({
  stepFilters,
  stepFilterGroups,
}: {
  stepFilters: StepFilterWithPotentiallyDeprecatedOperand[];
  stepFilterGroups: StepFilterGroup[];
}): StepFilterConversionFailure | undefined => {
  const groupIds = new Set(stepFilterGroups.map(({ id }) => id));

  if (stepFilterGroups.length === 0) {
    return undefined;
  }

  if (groupIds.size !== stepFilterGroups.length) {
    return {
      reason: 'INVALID_FILTER_GROUPS',
      message: 'Filter group ids must be unique',
    };
  }

  const filterWithoutGroup = stepFilters.find(
    ({ stepFilterGroupId }) => !groupIds.has(stepFilterGroupId),
  );

  if (!isDefined(filterWithoutGroup)) {
    return undefined;
  }

  return {
    stepFilterId: filterWithoutGroup.id,
    reason: 'INVALID_FILTER_GROUPS',
    message: `Filter group with id ${filterWithoutGroup.stepFilterGroupId} not found`,
  };
};

export const convertStepFiltersToExpressionNode = ({
  stepFilters = [],
  stepFilterGroups = [],
  fields,
  event,
  mode = 'STRICT',
}: {
  stepFilters?: StepFilterWithPotentiallyDeprecatedOperand[];
  stepFilterGroups?: StepFilterGroup[];
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
  mode?: StepFilterConversionMode;
}): StepFiltersToExpressionNodeConversion => {
  const filterGroupFailure = findFilterGroupFailure({
    stepFilters,
    stepFilterGroups,
  });

  if (isDefined(filterGroupFailure)) {
    return { isConverted: false, failures: [filterGroupFailure] };
  }

  const failures: StepFilterConversionFailure[] = [];
  const nodeByStepFilterId = new Map<string, ExpressionNode>();

  for (const stepFilter of stepFilters) {
    const conversion = convertStepFilter({ stepFilter, fields, event, mode });

    if ('failure' in conversion) {
      failures.push(conversion.failure);
    } else {
      nodeByStepFilterId.set(stepFilter.id, conversion.node);
    }
  }

  if (failures.length > 0) {
    return { isConverted: false, failures };
  }

  const toFilterNodes = (
    filters: StepFilterWithPotentiallyDeprecatedOperand[],
  ) => filters.map(({ id }) => nodeByStepFilterId.get(id)).filter(isDefined);

  const toGroupConditionNode = (group: StepFilterGroup): ExpressionNode => {
    const children = [
      ...toFilterNodes(
        stepFilters.filter(
          ({ stepFilterGroupId }) => stepFilterGroupId === group.id,
        ),
      ),
      ...stepFilterGroups
        .filter(
          ({ parentStepFilterGroupId }) => parentStepFilterGroupId === group.id,
        )
        .map(toGroupConditionNode),
    ];

    return children.length === 0
      ? toLiteralNode(true)
      : toGroupNode({ logicalOperator: group.logicalOperator, children });
  };

  const rootGroups = stepFilterGroups.filter(
    ({ parentStepFilterGroupId }) => !parentStepFilterGroupId,
  );
  const node = toGroupNode({
    logicalOperator: 'AND',
    children:
      rootGroups.length === 0
        ? toFilterNodes(stepFilters)
        : rootGroups.map(toGroupConditionNode),
  });

  return node.type === 'LITERAL' && node.value === true
    ? { isConverted: true }
    : { isConverted: true, node };
};
