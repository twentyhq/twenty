import {
  type FieldMetadataFormula,
  type FieldMetadataFormulaEvaluation,
} from 'twenty-shared/types';
import {
  compileFormulaExpression,
  getFieldMetadataFormulaEvaluation,
  getFieldMetadataFormulaCurrencyCodeExpression,
  getFieldMetadataFormulaExpression,
  isDefined,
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

// A formula that does not compile is left as written, with its evaluation, for the validator to report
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

  // Left out, a formula keeps its current evaluation, and a new one is computed on read
  const evaluation: FieldMetadataFormulaEvaluation =
    writtenFormula?.evaluation ??
    getFieldMetadataFormulaEvaluation({ formula: existingFormula }) ??
    'QUERY_TIME';
  const compileToTree = (formulaExpression: string) => {
    const compilation = compileFormulaExpression({
      expression: formulaExpression,
      fields,
      evaluation,
    });
    const parsing = parseExpressionNode(formulaExpression);

    return compilation.isValid && parsing.isValid
      ? resolveExpressionFieldReferences({ node: parsing.node, fields })
      : undefined;
  };

  const tree = compileToTree(expression);
  const currencyCodeTree = isDefined(currencyCodeExpression)
    ? compileToTree(currencyCodeExpression)
    : undefined;

  if (
    !isDefined(tree) ||
    (isDefined(currencyCodeExpression) && !isDefined(currencyCodeTree))
  ) {
    return {
      ...universalFlatFieldMetadata,
      formula: { ...writtenFormula, evaluation },
    };
  }

  const formula: FieldMetadataFormula = {
    tree,
    ...(isDefined(currencyCodeTree) ? { currencyCodeTree } : {}),
    ...keepStoredFormulaEvaluation(evaluation),
  };

  return { ...universalFlatFieldMetadata, formula };
};
