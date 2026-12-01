import {
  type FieldMetadataFormula,
  type FieldMetadataFormulaEvaluation,
  type ValidationRuleBindings,
} from 'twenty-shared/types';
import {
  compileFormulaExpression,
  getFieldMetadataFormulaEvaluation,
  getFieldMetadataFormulaCurrencyCodeExpression,
  getFieldMetadataFormulaExpression,
  getFormulaEvaluationFromBindings,
  isDefined,
  isFormulaExpressionComputableOnWrite,
  isFormulaFieldMetadata,
  parseExpressionNode,
  printFieldMetadataFormula,
  resolveExpressionFieldReferences,
} from 'twenty-shared/utils';

import {
  buildFormulaFieldDescriptorsFromUniversalFlatEntityMaps,
  type FormulaSourceUniversalFlatFieldMetadata,
  type FormulaSourceUniversalFlatObjectMetadata,
} from 'src/engine/metadata-modules/formula-field/utils/build-formula-field-descriptors-from-universal-flat-entity-maps.util';
import { isFieldMetadataFormulaEvaluationValid } from 'src/engine/metadata-modules/formula-field/utils/is-field-metadata-formula-evaluation-valid.util';
import { keepStoredFormulaEvaluation } from 'src/engine/metadata-modules/formula-field/utils/keep-stored-formula-evaluation.util';

// Text that does not compile is left as it is, for the validator to report
export const setFormulaFieldTrees = <
  TUniversalFlatFieldMetadata extends FormulaSourceUniversalFlatFieldMetadata,
>({
  universalFlatFieldMetadata,
  universalFlatObjectMetadataMaps,
  universalFlatFieldMetadataMaps,
  existingFormula,
}: {
  universalFlatFieldMetadata: TUniversalFlatFieldMetadata;
  universalFlatObjectMetadataMaps: {
    byUniversalIdentifier: Partial<
      Record<string, FormulaSourceUniversalFlatObjectMetadata>
    >;
  };
  universalFlatFieldMetadataMaps: {
    byUniversalIdentifier: Partial<
      Record<string, FormulaSourceUniversalFlatFieldMetadata>
    >;
  };
  existingFormula?: FieldMetadataFormula | null;
}): TUniversalFlatFieldMetadata => {
  const { formula: writtenFormula, name } = universalFlatFieldMetadata;
  const universalFlatObjectMetadata =
    universalFlatObjectMetadataMaps.byUniversalIdentifier[
      universalFlatFieldMetadata.objectMetadataUniversalIdentifier
    ];

  if (
    !isDefined(universalFlatObjectMetadata) ||
    !isFormulaFieldMetadata({ formula: writtenFormula }) ||
    !isFieldMetadataFormulaEvaluationValid(writtenFormula?.evaluation)
  ) {
    return universalFlatFieldMetadata;
  }

  const fields = buildFormulaFieldDescriptorsFromUniversalFlatEntityMaps({
    universalFlatObjectMetadata,
    universalFlatObjectMetadataMaps,
    universalFlatFieldMetadataMaps,
  }).filter((formulaFieldDescriptor) => formulaFieldDescriptor.name !== name);
  const { expression, currencyCodeExpression } = isDefined(
    getFieldMetadataFormulaExpression({ formula: writtenFormula }),
  )
    ? {
        expression: getFieldMetadataFormulaExpression({
          formula: writtenFormula,
        }),
        currencyCodeExpression: getFieldMetadataFormulaCurrencyCodeExpression({
          formula: writtenFormula,
        }),
      }
    : printFieldMetadataFormula({ formula: writtenFormula, fields });

  if (!isDefined(expression)) {
    return universalFlatFieldMetadata;
  }

  const compileToTree = (formulaExpression: string) => {
    const compilation = compileFormulaExpression({
      expression: formulaExpression,
      fields,
      evaluation: writtenFormula?.evaluation,
    });
    const parsing = parseExpressionNode(formulaExpression);

    return compilation.isValid && parsing.isValid
      ? {
          bindings: compilation.bindings,
          tree: resolveExpressionFieldReferences({
            node: parsing.node,
            fields,
          }),
        }
      : undefined;
  };

  const compiledExpression = compileToTree(expression);
  const compiledCurrencyCodeExpression = isDefined(currencyCodeExpression)
    ? compileToTree(currencyCodeExpression)
    : undefined;

  if (
    !isDefined(compiledExpression) ||
    (isDefined(currencyCodeExpression) &&
      !isDefined(compiledCurrencyCodeExpression))
  ) {
    return universalFlatFieldMetadata;
  }

  const bindings: ValidationRuleBindings = {
    ...compiledExpression.bindings,
    ...compiledCurrencyCodeExpression?.bindings,
  };
  // Left out, the value stays written to the column once it is, so formulas reading this one keep reading it
  const resolveEvaluation = (): FieldMetadataFormulaEvaluation => {
    if (isDefined(writtenFormula?.evaluation)) {
      return writtenFormula.evaluation;
    }

    const isAggregating =
      getFormulaEvaluationFromBindings({ bindings, fields }) === 'STORED';
    const existingEvaluation = getFieldMetadataFormulaEvaluation({
      formula: existingFormula,
    });
    // Computed on write only for as long as the record alone decides the value
    const isStillComputableOnWrite =
      existingEvaluation === 'WRITE_TIME' &&
      [expression, currencyCodeExpression]
        .filter(isDefined)
        .every((formulaExpression) =>
          isFormulaExpressionComputableOnWrite({
            expression: formulaExpression,
            fields,
          }),
        );

    if (isStillComputableOnWrite) {
      return 'WRITE_TIME';
    }

    return isAggregating ||
      existingEvaluation === 'STORED' ||
      existingEvaluation === 'WRITE_TIME'
      ? 'STORED'
      : 'QUERY_TIME';
  };
  const formula: FieldMetadataFormula = {
    tree: compiledExpression.tree,
    ...(isDefined(compiledCurrencyCodeExpression)
      ? { currencyCodeTree: compiledCurrencyCodeExpression.tree }
      : {}),
    ...keepStoredFormulaEvaluation(resolveEvaluation()),
  };

  return { ...universalFlatFieldMetadata, formula };
};
