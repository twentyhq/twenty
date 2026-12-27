import { type ExpressionNode } from '@/expression/types/ExpressionNode';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { type StepFilterConversionEvent } from '@/workflow/types/StepFilterConversionEvent';
import { type StepFilterConversionFailure } from '@/workflow/types/StepFilterConversionFailure';
import {
  type StepFilterGroup,
  type StepFilterWithPotentiallyDeprecatedOperand,
} from '@/types/StepFilters';
import { type StepFiltersToExpressionNodeConversion } from '@/workflow/types/StepFiltersToExpressionNodeConversion';
import { CustomError } from '@/utils/errors/CustomError';
import { convertViewFilterOperandToCoreOperand } from '@/utils/filter/utils/convert-view-filter-operand-to-core-operand.util';
import { buildStepFilterConditionNode } from '@/workflow/step-filter-expression/internal/buildStepFilterConditionNode';
import { parseStepFilterValue } from '@/workflow/step-filter-expression/internal/parseStepFilterValue';
import {
  toGroupNode,
  toLiteralNode,
} from '@/workflow/step-filter-expression/internal/stepFilterExpressionNodes';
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

const convertStepFilter = ({
  stepFilter,
  fields,
  event,
}: {
  stepFilter: StepFilterWithPotentiallyDeprecatedOperand;
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
}): StepFilterNodeConversion => {
  try {
    const left = parseStepFilterValue({
      value: stepFilter.stepOutputKey,
      fields,
      event,
    });

    if (left.kind !== 'VARIABLE' || !left.isNullable) {
      return throwStepFilterConversionError(
        'UNSUPPORTED_LEFT_VALUE',
        'The filtered value is not a variable of the trigger',
      );
    }

    return {
      node: buildStepFilterConditionNode({
        type: stepFilter.type,
        subFieldName: stepFilter.compositeFieldSubFieldName,
        operand: convertViewFilterOperandToCoreOperand(stepFilter.operand),
        left: left.operand,
        value: parseStepFilterValue({ value: stepFilter.value, fields, event }),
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

  return isDefined(filterWithoutGroup)
    ? {
        stepFilterId: filterWithoutGroup.id,
        reason: 'INVALID_FILTER_GROUPS',
        message: `Filter group with id ${filterWithoutGroup.stepFilterGroupId} not found`,
      }
    : undefined;
};

// Reads filters and groups as the workflow filter evaluation does: root groups all have to match, and a group that holds nothing matches
export const convertStepFiltersToExpressionNode = ({
  stepFilters = [],
  stepFilterGroups = [],
  fields,
  event,
}: {
  stepFilters?: StepFilterWithPotentiallyDeprecatedOperand[];
  stepFilterGroups?: StepFilterGroup[];
  fields: ExpressionFieldDescriptor[];
  event: StepFilterConversionEvent;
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
    const conversion = convertStepFilter({ stepFilter, fields, event });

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
      : toGroupNode(group.logicalOperator, children);
  };

  const rootGroups = stepFilterGroups.filter(
    ({ parentStepFilterGroupId }) => !parentStepFilterGroupId,
  );
  const node = toGroupNode(
    'AND',
    rootGroups.length === 0
      ? toFilterNodes(stepFilters)
      : rootGroups.map(toGroupConditionNode),
  );

  return node.type === 'LITERAL' && node.value === true
    ? { isConverted: true }
    : { isConverted: true, node };
};
