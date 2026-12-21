import { EXPRESSION_NOW_VARIABLE_NAME } from '@/constants/ExpressionNowVariableName';
import { compositeTypeDefinitions } from '@/types/composite-types/composite-type-definitions';
import { type FieldMetadataFormulaEvaluation } from '@/types/FieldMetadataFormulaEvaluation';
import { type ExpressionCompilationResult } from '@/types/ExpressionCompilationResult';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { compileExpression } from '@/utils/expression/compileExpression';
import { createExpressionEvaluator } from '@/utils/expression/createExpressionEvaluator';
import { getFormulaEvaluationFromBindings } from '@/utils/formula/getFormulaEvaluationFromBindings';
import { isFormulaEvaluationWrittenToColumn } from '@/utils/formula/isFormulaEvaluationWrittenToColumn';
import { isDefined } from '@/utils/validation/isDefined';
import { isExpressionCurrentWorkspaceMemberPath } from '@/utils/expression/isExpressionCurrentWorkspaceMemberPath';
import { isExpressionPreviousValuePath } from '@/utils/expression/isExpressionPreviousValuePath';
import { parseExpression } from '@/utils/expression/parseExpression';

// A composite field has one column per part, so a formula has to name the part it reads
const findCompositePathWithoutPart = ({
  paths,
  fields,
}: {
  paths: string[];
  fields: ExpressionFieldDescriptor[];
}): { path: string; partName: string } | undefined => {
  for (const path of paths) {
    const [rootSegment, ...memberSegments] = path.split('.');
    const rootField = fields.find(({ name }) => name === rootSegment);
    const readField =
      memberSegments.length === 0
        ? rootField
        : memberSegments.length === 1
          ? rootField?.relationTargetFields?.find(
              ({ name }) => name === memberSegments[0],
            )
          : undefined;
    const partName = isDefined(readField)
      ? compositeTypeDefinitions.get(readField.type)?.properties[0]?.name
      : undefined;

    if (isDefined(partName)) {
      return { path, partName };
    }
  }

  return undefined;
};

const UPDATED_AT_FIELD_NAME = 'updatedAt';

// Every recompute write bumps updatedAt, so a stored formula reading it could recompute forever
const findUpdatedAtPath = (paths: string[]): string | undefined =>
  paths.find((path) => path.split('.').pop() === UPDATED_AT_FIELD_NAME);

export const compileFormulaExpression = ({
  expression,
  fields,
  evaluation,
}: {
  expression: string;
  fields: ExpressionFieldDescriptor[];
  evaluation?: FieldMetadataFormulaEvaluation;
}): ExpressionCompilationResult => {
  const compilation = compileExpression({
    expression,
    fields,
    shouldAllowAggregates: true,
    shouldAllowCurrentWorkspaceMember: true,
  });

  if (!compilation.isValid) {
    return compilation;
  }

  const paths = parseExpression(expression).variables({
    withMembers: true,
  });
  const compositePathWithoutPart = findCompositePathWithoutPart({
    paths,
    fields,
  });

  if (isDefined(compositePathWithoutPart)) {
    const { path, partName } = compositePathWithoutPart;

    return {
      isValid: false,
      errorMessage: `"${path}" has several parts: read one of them, such as ${path}.${partName}`,
      errorCode: 'COMPOSITE_FIELD_WITHOUT_PART',
      errorParams: { path, subfieldName: partName },
    };
  }

  const previousValuePath = Object.keys(compilation.bindings).find(
    isExpressionPreviousValuePath,
  );

  if (isDefined(previousValuePath)) {
    return {
      isValid: false,
      errorMessage: `"${previousValuePath}" reads a previous value, which a formula cannot use`,
      errorCode: 'PREVIOUS_VALUE_IN_FORMULA',
      errorParams: { path: previousValuePath },
    };
  }

  const isAggregating =
    getFormulaEvaluationFromBindings({
      bindings: compilation.bindings,
      fields,
    }) === 'STORED';

  if (isAggregating && evaluation === 'QUERY_TIME') {
    return {
      isValid: false,
      errorMessage:
        'A formula that aggregates related records must be stored, as it is too costly to compute on every read',
      errorCode: 'AGGREGATE_IN_LIVE_FORMULA',
    };
  }

  if (evaluation === 'WRITE_TIME') {
    const readFields = Object.values(compilation.bindings).map(
      (universalIdentifier) =>
        fields.find(
          (field) => field.universalIdentifier === universalIdentifier,
        ),
    );
    // Neither changes with a write of this record, so the value would go stale without one
    const unsupportedField = readFields.find(
      (field) =>
        isDefined(field?.relationType) || field?.formulaEvaluation === 'STORED',
    );

    if (isDefined(unsupportedField)) {
      return {
        isValid: false,
        errorMessage: isDefined(unsupportedField.relationType)
          ? `A formula computed on save reads only its own record, and "${unsupportedField.name}" is a relation. Compute it in the background instead.`
          : `A formula computed on save cannot read "${unsupportedField.name}", which is computed in the background. Compute it in the background too.`,
        errorCode: isDefined(unsupportedField.relationType)
          ? 'RELATED_RECORD_IN_WRITE_TIME_FORMULA'
          : 'BACKGROUND_FORMULA_IN_WRITE_TIME_FORMULA',
        errorParams: { fieldName: unsupportedField.name },
      };
    }
  }

  const isStored =
    isFormulaEvaluationWrittenToColumn(evaluation) || isAggregating;
  // Neither `now` nor the reader comes from a record, so a stored value reading one would be wrong for the next read
  const unsupportedPath = isStored
    ? paths.find(
        (path) =>
          path === EXPRESSION_NOW_VARIABLE_NAME ||
          isExpressionCurrentWorkspaceMemberPath(path),
      )
    : undefined;

  const updatedAtPath = isStored ? findUpdatedAtPath(paths) : undefined;

  if (isDefined(updatedAtPath)) {
    return {
      isValid: false,
      errorMessage: `A stored formula cannot read "${updatedAtPath}"`,
      errorCode: 'UPDATED_AT_IN_STORED_FORMULA',
      errorParams: { path: updatedAtPath },
    };
  }

  if (isDefined(unsupportedPath)) {
    return {
      isValid: false,
      errorMessage: `A stored formula cannot read "${unsupportedPath}". Read it from a live formula instead.`,
      errorCode: 'NOT_SUPPORTED_IN_STORED_FORMULA',
      errorParams: { path: unsupportedPath },
    };
  }

  const emptyRecordEvaluation = createExpressionEvaluator({
    expression,
    fields,
  })({ record: {}, now: new Date().toISOString() });

  if (emptyRecordEvaluation.status === 'errored') {
    return {
      isValid: false,
      errorMessage: emptyRecordEvaluation.errorMessage,
      errorCode: emptyRecordEvaluation.errorCode,
    };
  }

  return compilation;
};
