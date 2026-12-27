import { EXPRESSION_EVENT_VARIABLE_NAME } from 'twenty-shared/constants';
import { type EventOccurrence } from 'twenty-shared/application';
import { parseStoredExpressionTree } from 'twenty-shared/expression';
import { type StoredExpressionTree } from 'twenty-shared/types';
import {
  compileValidationRuleExpressionNode,
  createValidationRuleExpressionNodeEvaluator,
  isDefined,
} from 'twenty-shared/utils';

type AppEventOccurrenceConditionMatch = {
  isMatching: boolean;
  conditionErrorMessage?: string;
};

const VARIABLE_ROOT_NAMES = [EXPRESSION_EVENT_VARIABLE_NAME];

// The tree reads the occurrence as `event`: event.id, event.type, event.occurredAt and event.properties.<name>,
// where a workflow filter on `trigger.<path>` is converted to. An occurrence is no record, so a tree naming a field
// matches nothing, like any condition that fails to evaluate
export const matchAppEventOccurrenceCondition = ({
  conditionTree,
  occurrence,
}: {
  conditionTree: StoredExpressionTree | undefined;
  occurrence: EventOccurrence;
}): AppEventOccurrenceConditionMatch => {
  if (!isDefined(conditionTree)) {
    return { isMatching: true };
  }

  const node = parseStoredExpressionTree({ tree: conditionTree });

  if (!isDefined(node)) {
    return { isMatching: false, conditionErrorMessage: 'Expression is empty' };
  }

  const compilation = compileValidationRuleExpressionNode({
    node,
    fields: [],
    variableRootNames: VARIABLE_ROOT_NAMES,
  });

  if (!compilation.isValid) {
    return {
      isMatching: false,
      conditionErrorMessage: compilation.errorMessage,
    };
  }

  const result = createValidationRuleExpressionNodeEvaluator({
    node,
    fields: [],
    variableRootNames: VARIABLE_ROOT_NAMES,
  })({
    now: new Date().toISOString(),
    variables: { [EXPRESSION_EVENT_VARIABLE_NAME]: occurrence },
  });

  return result.status === 'errored'
    ? { isMatching: false, conditionErrorMessage: result.errorMessage }
    : { isMatching: result.status === 'passed' };
};
