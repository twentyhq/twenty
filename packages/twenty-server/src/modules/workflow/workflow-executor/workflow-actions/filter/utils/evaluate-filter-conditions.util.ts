import {
  isNonEmptyArray,
  isNonEmptyString,
  isObject,
  isString,
} from '@sniptt/guards';
import isEqual from 'lodash.isequal';
import { Temporal } from 'temporal-polyfill';
import {
  type StepFilter,
  type StepFilterGroup,
  ViewFilterOperand,
  type ViewFilterOperandDeprecated,
} from 'twenty-shared/types';
import {
  convertViewFilterOperandToCoreOperand as convertViewFilterOperandDeprecated,
  dateRangeFilterValueSchema,
  isDefined,
  isMatchingMultiSelectFilter,
  isMatchingSelectFilter,
  isSamePlainDate,
  parseJson,
  parseToInstantOrThrow,
} from 'twenty-shared/utils';
import { parseBooleanFromStringValue } from 'twenty-shared/workflow';

import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { findDefaultNullEquivalentValue } from 'src/modules/workflow/workflow-executor/workflow-actions/filter/utils/find-default-null-equivalent-value.util';
import { parseAndEvaluateRelativeDateFilter } from 'src/modules/workflow/workflow-executor/workflow-actions/filter/utils/parse-and-evaluate-relative-date-filter.util';

export type ResolvedFilterWithPotentiallyDeprecatedOperand = Omit<
  StepFilter,
  'value' | 'stepOutputKey' | 'operand'
> & {
  rightOperand: unknown;
  leftOperand: unknown;
  operand: ViewFilterOperand | ViewFilterOperandDeprecated;
};

type ResolvedFilter = ResolvedFilterWithPotentiallyDeprecatedOperand & {
  operand: ViewFilterOperand;
};

function evaluateFilter(
  filter: ResolvedFilterWithPotentiallyDeprecatedOperand,
): boolean {
  const filterWithConvertedOperand = {
    ...filter,
    operand: convertViewFilterOperandDeprecated(filter.operand),
  };

  switch (filter.type) {
    case 'NUMBER':
    case 'NUMERIC':
    case 'number':
      return evaluateNumberFilter(filterWithConvertedOperand);
    case 'DATE':
    case 'DATE_TIME':
      return evaluateDateFilter(filterWithConvertedOperand);
    case 'TEXT':
    case 'MULTI_SELECT':
    case 'FULL_NAME':
    case 'EMAILS':
    case 'PHONES':
    case 'ADDRESS':
    case 'LINKS':
    case 'ARRAY':
    case 'array':
      return evaluateTextAndArrayFilter(
        filterWithConvertedOperand,
        filter.type,
        filter.compositeFieldSubFieldName,
      );
    case 'RAW_JSON':
      return evaluateRawJsonFilter(filterWithConvertedOperand);
    case 'SELECT':
      return evaluateSelectFilter(filterWithConvertedOperand);
    case 'BOOLEAN':
    case 'boolean':
      return evaluateBooleanFilter(filterWithConvertedOperand);
    case 'UUID':
      return evaluateUuidFilter(filterWithConvertedOperand);
    case 'RATING':
      return evaluateRatingFilter(filterWithConvertedOperand);
    case 'RELATION':
      return evaluateRelationFilter(filterWithConvertedOperand);
    case 'CURRENCY':
      return evaluateCurrencyFilter(filterWithConvertedOperand);
    case 'ACTOR':
      return evaluateActorFilter(filterWithConvertedOperand);
    default:
      return evaluateDefaultFilter(filterWithConvertedOperand);
  }
}

type FilterGroupEvaluationContext = {
  groupById: Map<string, StepFilterGroup>;
  childGroupsByParentId: Map<string, StepFilterGroup[]>;
  filtersByGroupId: Map<
    string,
    ResolvedFilterWithPotentiallyDeprecatedOperand[]
  >;
  resultByGroupId: Map<string, boolean>;
  groupIdsInEvaluation: Set<string>;
};

const appendToMapEntry = <TItem>(
  itemsByKey: Map<string, TItem[]>,
  key: string,
  item: TItem,
) => {
  const items = itemsByKey.get(key);

  if (isDefined(items)) {
    items.push(item);
  } else {
    itemsByKey.set(key, [item]);
  }
};

const buildFilterGroupEvaluationContext = (
  filterGroups: StepFilterGroup[],
  filters: ResolvedFilterWithPotentiallyDeprecatedOperand[],
): FilterGroupEvaluationContext => {
  const context: FilterGroupEvaluationContext = {
    groupById: new Map(),
    childGroupsByParentId: new Map(),
    filtersByGroupId: new Map(),
    resultByGroupId: new Map(),
    groupIdsInEvaluation: new Set(),
  };

  for (const filterGroup of filterGroups) {
    if (!context.groupById.has(filterGroup.id)) {
      context.groupById.set(filterGroup.id, filterGroup);
    }

    if (isDefined(filterGroup.parentStepFilterGroupId)) {
      appendToMapEntry(
        context.childGroupsByParentId,
        filterGroup.parentStepFilterGroupId,
        filterGroup,
      );
    }
  }

  for (const filter of filters) {
    appendToMapEntry(
      context.filtersByGroupId,
      filter.stepFilterGroupId,
      filter,
    );
  }

  return context;
};

function evaluateFilterGroup(
  groupId: string,
  context: FilterGroupEvaluationContext,
): boolean {
  const memoizedResult = context.resultByGroupId.get(groupId);

  if (isDefined(memoizedResult)) {
    return memoizedResult;
  }

  const group = context.groupById.get(groupId);

  if (!group) {
    throw new Error(`Filter group with id ${groupId} not found`);
  }

  if (context.groupIdsInEvaluation.has(groupId)) {
    throw new Error(`Filter group with id ${groupId} is nested in itself`);
  }

  context.groupIdsInEvaluation.add(groupId);

  const allResults = [
    ...(context.filtersByGroupId.get(groupId) ?? []).map((filter) =>
      evaluateFilter(filter),
    ),
    ...(context.childGroupsByParentId.get(groupId) ?? []).map((childGroup) =>
      evaluateFilterGroup(childGroup.id, context),
    ),
  ];

  const result =
    allResults.length === 0 ||
    evaluateLogicalOperator(group.logicalOperator, allResults);

  context.resultByGroupId.set(groupId, result);

  return result;
}

function evaluateLogicalOperator(
  logicalOperator: StepFilterGroup['logicalOperator'],
  results: boolean[],
): boolean {
  switch (logicalOperator) {
    case 'AND':
      return results.every((result) => result);

    case 'OR':
      return results.some((result) => result);

    default:
      throw new Error(`Unknown logical operator: ${logicalOperator}`);
  }
}

function contains(leftValue: unknown, rightValue: unknown): boolean {
  if (Array.isArray(leftValue) && Array.isArray(rightValue)) {
    return leftValue.some((item) => rightValue.includes(item));
  }

  if (
    (Array.isArray(leftValue) || isString(leftValue)) &&
    isString(rightValue)
  ) {
    const parsedRightValue = parseJson<unknown>(rightValue);

    if (Array.isArray(parsedRightValue)) {
      return parsedRightValue.some((item) => leftValue.includes(item));
    }

    return leftValue.includes(rightValue);
  }

  return String(leftValue).includes(String(rightValue));
}

function evaluateTextAndArrayFilter(
  filter: ResolvedFilter,
  filterType: string,
  compositeFieldSubFieldName: string | undefined,
): boolean {
  //TODO : nullEquivalentRightValue to remove once feature flag removed + workflow action based on common api
  const nullEquivalentRightValue = findDefaultNullEquivalentValue({
    value: filter.rightOperand,
    fieldMetadataType: filterType,
    key: compositeFieldSubFieldName,
  });

  switch (filter.operand) {
    case ViewFilterOperand.CONTAINS:
      return (
        contains(filter.leftOperand, filter.rightOperand) ||
        (isDefined(nullEquivalentRightValue) &&
          !isNotEmptyTextOrArray(filter.leftOperand))
      );
    case ViewFilterOperand.DOES_NOT_CONTAIN:
      return (
        !contains(filter.leftOperand, filter.rightOperand) ||
        (isDefined(nullEquivalentRightValue) &&
          isNotEmptyTextOrArray(filter.leftOperand))
      );
    case ViewFilterOperand.IS:
      return isEqual(filter.leftOperand, filter.rightOperand);
    case ViewFilterOperand.IS_NOT:
      return !isEqual(filter.leftOperand, filter.rightOperand);
    case ViewFilterOperand.IS_EMPTY:
      return !isNotEmptyTextOrArray(filter.leftOperand);

    case ViewFilterOperand.IS_NOT_EMPTY:
      return isNotEmptyTextOrArray(filter.leftOperand);

    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for this filter type`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

function parseRawJsonOperand(leftOperand: unknown): unknown {
  if (!isString(leftOperand)) {
    return leftOperand;
  }

  if (leftOperand.trim() === 'null') {
    return null;
  }

  return parseJson<unknown>(leftOperand) ?? leftOperand;
}

function evaluateRawJsonFilter(filter: ResolvedFilter): boolean {
  const jsonValue = parseRawJsonOperand(filter.leftOperand);
  const isEmpty = !isDefined(jsonValue) || jsonValue === '';

  const containsSearchValue = () =>
    !isEmpty &&
    JSON.stringify(jsonValue)
      .toLowerCase()
      .includes(String(filter.rightOperand ?? '').toLowerCase());

  switch (filter.operand) {
    case ViewFilterOperand.CONTAINS:
      return containsSearchValue();
    case ViewFilterOperand.DOES_NOT_CONTAIN:
      return !containsSearchValue();
    case ViewFilterOperand.IS_EMPTY:
      return isEmpty;
    case ViewFilterOperand.IS_NOT_EMPTY:
      return !isEmpty;
    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for raw JSON filter`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

function isNotEmptyTextOrArray(value: unknown): boolean {
  return isNonEmptyString(value) || isNonEmptyArray(value);
}

function evaluateBooleanFilter(filter: ResolvedFilter): boolean {
  switch (filter.operand) {
    case ViewFilterOperand.IS:
      return (
        parseBooleanFromStringValue(filter.leftOperand) ===
        parseBooleanFromStringValue(filter.rightOperand)
      );
    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for boolean filter`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

function parseDateOperandToInstant(value: unknown): Temporal.Instant | null {
  try {
    if (value instanceof Date && !Number.isNaN(value.getTime())) {
      return Temporal.Instant.fromEpochMilliseconds(value.getTime());
    }

    return parseToInstantOrThrow(String(value));
  } catch {
    return null;
  }
}

function toUtcPlainDate(instant: Temporal.Instant): Temporal.PlainDate {
  return instant.toZonedDateTimeISO('UTC').toPlainDate();
}

function evaluateDateFilter(filter: ResolvedFilter): boolean {
  if (filter.operand === ViewFilterOperand.IS_EMPTY) {
    return !isDefined(filter.leftOperand) || filter.leftOperand === '';
  }

  if (filter.operand === ViewFilterOperand.IS_NOT_EMPTY) {
    return isDefined(filter.leftOperand) && filter.leftOperand !== '';
  }

  const leftInstant = parseDateOperandToInstant(filter.leftOperand);

  if (!isDefined(leftInstant)) {
    return false;
  }

  switch (filter.operand) {
    case ViewFilterOperand.IS: {
      const rightInstant = parseDateOperandToInstant(filter.rightOperand);

      return (
        isDefined(rightInstant) &&
        isSamePlainDate(
          toUtcPlainDate(leftInstant),
          toUtcPlainDate(rightInstant),
        )
      );
    }

    case ViewFilterOperand.IS_IN_PAST:
      return Temporal.Instant.compare(leftInstant, Temporal.Now.instant()) < 0;

    case ViewFilterOperand.IS_IN_FUTURE:
      return Temporal.Instant.compare(leftInstant, Temporal.Now.instant()) > 0;

    case ViewFilterOperand.IS_TODAY:
      return isSamePlainDate(
        toUtcPlainDate(leftInstant),
        Temporal.Now.zonedDateTimeISO('UTC').toPlainDate(),
      );

    case ViewFilterOperand.IS_BEFORE: {
      const rightInstant = parseDateOperandToInstant(filter.rightOperand);

      return (
        isDefined(rightInstant) &&
        Temporal.Instant.compare(leftInstant, rightInstant) < 0
      );
    }

    case ViewFilterOperand.IS_AFTER: {
      const rightInstant = parseDateOperandToInstant(filter.rightOperand);

      return (
        isDefined(rightInstant) &&
        Temporal.Instant.compare(leftInstant, rightInstant) > 0
      );
    }

    case ViewFilterOperand.IS_BETWEEN: {
      const dateRange = dateRangeFilterValueSchema.safeParse(
        isString(filter.rightOperand)
          ? filter.rightOperand
          : JSON.stringify(filter.rightOperand),
      );

      if (!dateRange.success) {
        return false;
      }

      const leftPlainDate = toUtcPlainDate(leftInstant);

      return (
        Temporal.PlainDate.compare(leftPlainDate, dateRange.data.start) >= 0 &&
        Temporal.PlainDate.compare(leftPlainDate, dateRange.data.end) <= 0
      );
    }

    case ViewFilterOperand.IS_RELATIVE:
      return parseAndEvaluateRelativeDateFilter({
        dateToCheck: new Date(leftInstant.epochMilliseconds),
        relativeDateString: String(filter.rightOperand),
      });

    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for date filter`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

function evaluateUuidFilter(filter: ResolvedFilter): boolean {
  switch (filter.operand) {
    case ViewFilterOperand.IS:
      return filter.leftOperand === filter.rightOperand;
    case ViewFilterOperand.IS_NOT:
      return filter.leftOperand !== filter.rightOperand;
    case ViewFilterOperand.IS_EMPTY:
      return !isNonEmptyString(filter.leftOperand);
    case ViewFilterOperand.IS_NOT_EMPTY:
      return isNonEmptyString(filter.leftOperand);
    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for uuid filter`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

// Rating values are stored as enum strings 'RATING_1'..'RATING_5'. Comparisons
// must operate on the numeric rank (1..5), not lexicographic order or Number()
// on the enum string (which would be NaN).
function parseRatingRank(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.length > 0) {
    const ratingPrefixMatch = value.match(/^RATING_(\d+)$/);

    if (ratingPrefixMatch !== null) {
      return Number(ratingPrefixMatch[1]);
    }

    const numericValue = Number(value);

    if (Number.isFinite(numericValue)) {
      return numericValue;
    }
  }

  return undefined;
}

function evaluateRatingFilter(filter: ResolvedFilter): boolean {
  const leftRank = parseRatingRank(filter.leftOperand);
  const rightRank = parseRatingRank(filter.rightOperand);

  switch (filter.operand) {
    case ViewFilterOperand.IS:
      return isDefined(leftRank) && leftRank === rightRank;
    case ViewFilterOperand.IS_NOT:
      return !isDefined(leftRank) || leftRank !== rightRank;
    case ViewFilterOperand.GREATER_THAN_OR_EQUAL:
      return (
        isDefined(leftRank) && isDefined(rightRank) && leftRank >= rightRank
      );
    case ViewFilterOperand.LESS_THAN_OR_EQUAL:
      return (
        isDefined(leftRank) && isDefined(rightRank) && leftRank <= rightRank
      );
    case ViewFilterOperand.IS_EMPTY:
      return !isDefined(leftRank);
    case ViewFilterOperand.IS_NOT_EMPTY:
      return isDefined(leftRank);
    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for rating filter`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

function evaluateRelationFilter(filter: ResolvedFilter): boolean {
  // compare only the ids. If the left operand is the relation object, get the id
  const leftValue =
    isObject(filter.leftOperand) && 'id' in filter.leftOperand
      ? filter.leftOperand.id
      : filter.leftOperand;

  const rightValue =
    isObject(filter.rightOperand) && 'id' in filter.rightOperand
      ? filter.rightOperand.id
      : filter.rightOperand;

  switch (filter.operand) {
    case ViewFilterOperand.IS:
      return leftValue === rightValue;
    case ViewFilterOperand.IS_NOT:
      return leftValue !== rightValue;
    case ViewFilterOperand.IS_EMPTY:
      return !isNonEmptyString(leftValue);
    case ViewFilterOperand.IS_NOT_EMPTY:
      return isNonEmptyString(leftValue);
    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for relation filter`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

function evaluateCurrencyFilter(filter: ResolvedFilter): boolean {
  if (filter.compositeFieldSubFieldName === 'currencyCode') {
    switch (filter.operand) {
      case ViewFilterOperand.IS:
        return contains(filter.leftOperand, filter.rightOperand);
      case ViewFilterOperand.IS_NOT:
        return !contains(filter.leftOperand, filter.rightOperand);
      case ViewFilterOperand.IS_EMPTY:
        return !isNonEmptyString(filter.leftOperand);
      case ViewFilterOperand.IS_NOT_EMPTY:
        return isNonEmptyString(filter.leftOperand);
      default:
        throw new WorkflowStepExecutorException(
          `Operand ${filter.operand} not supported for currency filter`,
          WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
        );
    }
  } else {
    return evaluateNumberFilter(filter);
  }
}

function isEmptyNumberValue(value: unknown): boolean {
  return !isDefined(value) || value === '';
}

function evaluateNumberFilter(filter: ResolvedFilter): boolean {
  const leftValue = filter.leftOperand;
  const rightValue = filter.rightOperand;
  const isLeftValueEmpty = isEmptyNumberValue(leftValue);

  switch (filter.operand) {
    case ViewFilterOperand.GREATER_THAN_OR_EQUAL:
      return !isLeftValueEmpty && Number(leftValue) >= Number(rightValue);

    case ViewFilterOperand.LESS_THAN_OR_EQUAL:
      return !isLeftValueEmpty && Number(leftValue) <= Number(rightValue);

    case ViewFilterOperand.IS_EMPTY:
      return isLeftValueEmpty;

    case ViewFilterOperand.IS_NOT_EMPTY:
      return !isLeftValueEmpty;

    case ViewFilterOperand.IS:
      return !isLeftValueEmpty && Number(leftValue) === Number(rightValue);

    case ViewFilterOperand.IS_NOT:
      return isLeftValueEmpty || Number(leftValue) !== Number(rightValue);

    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for number filter`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

function evaluateDefaultFilter(filter: ResolvedFilter): boolean {
  const leftValue = filter.leftOperand;
  const rightValue = filter.rightOperand;

  switch (filter.operand) {
    case ViewFilterOperand.IS:
      return leftValue == rightValue;
    case ViewFilterOperand.IS_NOT:
      return leftValue != rightValue;
    case ViewFilterOperand.IS_EMPTY:
      return !isNotEmptyTextOrArray(leftValue);
    case ViewFilterOperand.IS_NOT_EMPTY:
      return isNotEmptyTextOrArray(leftValue);
    case ViewFilterOperand.CONTAINS:
      return contains(leftValue, rightValue);
    case ViewFilterOperand.DOES_NOT_CONTAIN:
      return !contains(leftValue, rightValue);
    case ViewFilterOperand.GREATER_THAN_OR_EQUAL:
      return Number(leftValue) >= Number(rightValue);
    case ViewFilterOperand.LESS_THAN_OR_EQUAL:
      return Number(leftValue) <= Number(rightValue);
    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for ${filter.type} filter type`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

function parseSelectFilterOptions(rightOperand: unknown): string[] {
  if (Array.isArray(rightOperand)) {
    return rightOperand.filter(isString);
  }

  if (isString(rightOperand)) {
    try {
      const parsedRightOperand: unknown = JSON.parse(rightOperand);

      if (Array.isArray(parsedRightOperand)) {
        return parsedRightOperand.filter(isString);
      }

      return [rightOperand];
    } catch {
      return [rightOperand];
    }
  }

  return [];
}

function isMatchingSelectedOption(
  leftOperand: unknown,
  options: string[],
): boolean {
  const nonEmptyOptions = options.filter((option) => option !== '');
  const hasEmptyOption = nonEmptyOptions.length !== options.length;

  if (Array.isArray(leftOperand)) {
    return (
      isMatchingMultiSelectFilter({
        multiSelectFilter: { containsAny: nonEmptyOptions },
        value: leftOperand,
      }) ||
      (hasEmptyOption && leftOperand.length === 0)
    );
  }

  const value = isString(leftOperand) ? leftOperand : null;

  return (
    isMatchingSelectFilter({
      selectFilter: { in: nonEmptyOptions },
      value,
    }) ||
    (hasEmptyOption && value === null)
  );
}

function evaluateSelectFilter(filter: ResolvedFilter): boolean {
  switch (filter.operand) {
    case ViewFilterOperand.IS:
      return isMatchingSelectedOption(
        filter.leftOperand,
        parseSelectFilterOptions(filter.rightOperand),
      );
    case ViewFilterOperand.IS_NOT:
      return !isMatchingSelectedOption(
        filter.leftOperand,
        parseSelectFilterOptions(filter.rightOperand),
      );
    case ViewFilterOperand.IS_EMPTY:
      return !isNotEmptyTextOrArray(filter.leftOperand);

    case ViewFilterOperand.IS_NOT_EMPTY:
      return isNotEmptyTextOrArray(filter.leftOperand);
    default:
      throw new WorkflowStepExecutorException(
        `Operand ${filter.operand} not supported for select filter`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
  }
}

function evaluateActorFilter(filter: ResolvedFilter): boolean {
  const { compositeFieldSubFieldName } = filter;

  if (compositeFieldSubFieldName === 'source') {
    return evaluateSelectFilter(filter);
  }

  if (compositeFieldSubFieldName === 'workspaceMemberId') {
    return evaluateRelationFilter(filter);
  }

  return evaluateTextAndArrayFilter(filter, 'TEXT', compositeFieldSubFieldName);
}

export function evaluateFilterConditions({
  filterGroups = [],
  filters = [],
}: {
  filterGroups?: StepFilterGroup[];
  filters?: ResolvedFilterWithPotentiallyDeprecatedOperand[];
}): boolean {
  if (filterGroups.length === 0 && filters.length === 0) {
    return true;
  }

  if (filterGroups.length > 0) {
    const groupIds = new Set(filterGroups.map((g) => g.id));

    if (groupIds.size !== filterGroups.length) {
      throw new WorkflowStepExecutorException(
        'Filter group ids must be unique',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_INPUT,
      );
    }

    for (const filter of filters) {
      if (!groupIds.has(filter.stepFilterGroupId)) {
        throw new Error(
          `Filter group with id ${filter.stepFilterGroupId} not found`,
        );
      }
    }
  }

  const rootGroups = filterGroups.filter((g) => !g.parentStepFilterGroupId);

  if (rootGroups.length === 0 && filters.length > 0) {
    const filterResults = filters.map((filter) => evaluateFilter(filter));

    return filterResults.every((result) => result);
  }

  const context = buildFilterGroupEvaluationContext(filterGroups, filters);

  const rootResults = rootGroups.map((rootGroup) =>
    evaluateFilterGroup(rootGroup.id, context),
  );

  return rootResults.every((result) => result);
}
