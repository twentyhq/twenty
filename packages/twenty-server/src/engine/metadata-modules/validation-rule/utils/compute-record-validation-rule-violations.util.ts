/* @license Enterprise */

import { parseStoredExpressionTree } from 'twenty-shared/expression';
import {
  type ObjectRecord,
  type ExpressionFieldDescriptor,
} from 'twenty-shared/types';
import {
  createValidationRuleExpressionNodeEvaluator,
  isDefined,
} from 'twenty-shared/utils';

import { type FlatValidationRule } from 'src/engine/metadata-modules/flat-validation-rule/types/flat-validation-rule.type';
import { type RecordValidationRuleViolation } from 'src/engine/metadata-modules/validation-rule/types/record-validation-rule-violation.type';

type ComputeRecordValidationRuleViolationsResult = {
  violations: RecordValidationRuleViolation[];
  evaluationErrors: RecordValidationRuleViolation[];
};

export const computeRecordValidationRuleViolations = ({
  records,
  validationRules,
  fields,
  now,
  inputIndexByRecordId,
  previousRecordById,
  maxViolations,
}: {
  records: ObjectRecord[];
  validationRules: Pick<
    FlatValidationRule,
    'id' | 'tree' | 'message' | 'errorFieldMetadataId'
  >[];
  fields: ExpressionFieldDescriptor[];
  now: string;
  inputIndexByRecordId: Map<string, number>;
  previousRecordById?: Map<string, ObjectRecord>;
  maxViolations: number;
}): ComputeRecordValidationRuleViolationsResult => {
  const violations: RecordValidationRuleViolation[] = [];
  const evaluationErrors: RecordValidationRuleViolation[] = [];

  const ruleEvaluators = validationRules.map((validationRule) => {
    const node = parseStoredExpressionTree({ tree: validationRule.tree });

    return {
      validationRule,
      evaluate: isDefined(node)
        ? createValidationRuleExpressionNodeEvaluator({ node, fields })
        : undefined,
    };
  });

  for (const record of records) {
    for (const { validationRule, evaluate } of ruleEvaluators) {
      if (violations.length + evaluationErrors.length >= maxViolations) {
        return { violations, evaluationErrors };
      }

      const evaluationResult = evaluate?.({
        record,
        previousRecord: previousRecordById?.get(String(record.id)),
        now,
      });

      if (evaluationResult?.status === 'passed') {
        continue;
      }

      const violation: RecordValidationRuleViolation = {
        ruleId: validationRule.id,
        message: validationRule.message,
        fieldMetadataId: validationRule.errorFieldMetadataId,
        recordId: String(record.id),
        inputIndex: inputIndexByRecordId.get(String(record.id)) ?? null,
      };

      if (evaluationResult?.status === 'failed') {
        violations.push(violation);
      } else {
        evaluationErrors.push(violation);
      }
    }
  }

  return { violations, evaluationErrors };
};
