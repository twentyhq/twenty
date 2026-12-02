import { type ExpressionNode } from 'twenty-shared/expression';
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

import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { type FieldInputTranspilationResult } from 'src/engine/metadata-modules/flat-field-metadata/types/field-input-transpilation-result.type';
import { buildInvalidFormulaError } from 'src/engine/metadata-modules/formula-field/utils/build-invalid-formula-error.util';
import {
  buildFormulaFieldDescriptorsFromUniversalFlatEntityMaps,
  type FormulaSourceUniversalFlatFieldMetadata,
  type FormulaSourceUniversalFlatObjectMetadata,
} from 'src/engine/metadata-modules/formula-field/utils/build-formula-field-descriptors-from-universal-flat-entity-maps.util';
import { isFieldMetadataFormulaEvaluationValid } from 'src/engine/metadata-modules/formula-field/utils/is-field-metadata-formula-evaluation-valid.util';
import { keepStoredFormulaEvaluation } from 'src/engine/metadata-modules/formula-field/utils/keep-stored-formula-evaluation.util';

// Left as written when there is nothing to compile, so the validator reports why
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
}): FieldInputTranspilationResult<TUniversalFlatFieldMetadata> => {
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
    return { status: 'success', result: universalFlatFieldMetadata };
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
    return { status: 'success', result: universalFlatFieldMetadata };
  }

  const evaluation: FieldMetadataFormulaEvaluation =
    writtenFormula?.evaluation ??
    getFieldMetadataFormulaEvaluation({ formula: existingFormula }) ??
    'QUERY_TIME';
  const errors: FlatFieldMetadataValidationError[] = [];
  const compileToTree = (
    formulaExpression: string,
  ): ExpressionNode | undefined => {
    const compilation = compileFormulaExpression({
      expression: formulaExpression,
      fields,
      evaluation,
    });
    const parsing = compilation.isValid
      ? parseExpressionNode(formulaExpression)
      : compilation;

    if (!parsing.isValid) {
      errors.push(
        buildInvalidFormulaError({
          errorMessage: parsing.errorMessage,
          value: formulaExpression,
        }),
      );

      return undefined;
    }

    return resolveExpressionFieldReferences({ node: parsing.node, fields });
  };

  const tree = compileToTree(expression);
  const currencyCodeTree = isDefined(currencyCodeExpression)
    ? compileToTree(currencyCodeExpression)
    : undefined;

  if (!isDefined(tree) || errors.length > 0) {
    return { status: 'fail', errors };
  }

  const formula: FieldMetadataFormula = {
    tree,
    ...(isDefined(currencyCodeTree) ? { currencyCodeTree } : {}),
    ...keepStoredFormulaEvaluation(evaluation),
  };

  return {
    status: 'success',
    result: { ...universalFlatFieldMetadata, formula },
  };
};
