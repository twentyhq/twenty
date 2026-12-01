import { msg } from '@lingui/core/macro';
import isEqual from 'lodash.isequal';
import { type FieldMetadataFormula, RelationType } from 'twenty-shared/types';
import {
  compileFormulaExpression,
  getFieldMetadataFormulaEvaluation,
  getFieldMetadataFormulaTree,
  isDefined,
  isFormulaFieldMetadata,
  isFormulaFieldMetadataType,
  listFieldMetadataFormulaFieldNodes,
  parseExpressionNode,
  printFieldMetadataFormula,
} from 'twenty-shared/utils';
import { printExpressionNode } from 'twenty-shared/expression';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import {
  buildFormulaFieldDescriptorsFromUniversalFlatEntityMaps,
  type FormulaSourceUniversalFlatFieldMetadata,
  type FormulaSourceUniversalFlatObjectMetadata,
} from 'src/engine/metadata-modules/formula-field/utils/build-formula-field-descriptors-from-universal-flat-entity-maps.util';
import { buildFormulaSqlReferenceResolverFromDescriptors } from 'src/engine/metadata-modules/formula-field/utils/build-formula-sql-reference-resolver-from-descriptors.util';
import { compileFormulaFieldToSql } from 'src/engine/metadata-modules/formula-field/utils/compile-formula-field-to-sql.util';
import { doesFormulaFieldReadItself } from 'src/engine/metadata-modules/formula-field/utils/does-formula-field-read-itself.util';
import { isFieldMetadataFormulaEvaluationValid } from 'src/engine/metadata-modules/formula-field/utils/is-field-metadata-formula-evaluation-valid.util';
import { isFieldMetadataFormulaUnchanged } from 'src/engine/metadata-modules/formula-field/utils/is-field-metadata-formula-unchanged.util';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-metadata.type';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

type FormulaSourceUniversalFlatFieldMetadataMaps = {
  byUniversalIdentifier: Partial<
    Record<string, FormulaSourceUniversalFlatFieldMetadata>
  >;
};

const toCanonicalFormulaText = (expression?: string) => {
  if (!isDefined(expression)) {
    return undefined;
  }

  const parsing = parseExpressionNode(expression);

  return parsing.isValid
    ? printExpressionNode({ node: parsing.node })
    : expression;
};

const toCanonicalFormulaTexts = ({
  expression,
  currencyCodeExpression,
}: {
  expression?: string;
  currencyCodeExpression?: string;
}) => ({
  expression: toCanonicalFormulaText(expression),
  currencyCodeExpression: toCanonicalFormulaText(currencyCodeExpression),
});

const buildMissingExpressionErrors = (
  formula: FieldMetadataFormula,
): FlatFieldMetadataValidationError[] => [
  {
    code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
    message: 'Formula must have a non-empty expression',
    userFriendlyMessage: msg`A formula needs an expression`,
    value: formula,
  },
];

export const validateFlatFieldMetadataFormula = ({
  flatFieldMetadataToValidate: {
    name,
    type,
    universalIdentifier,
    formula,
    objectMetadataUniversalIdentifier,
    isUnique,
    isSearchable,
  },
  existingFormula,
  universalFlatObjectMetadataMaps,
  universalFlatFieldMetadataMaps,
  pendingUniversalFlatFieldMetadataMaps,
  isFormulaFieldEnabled,
}: {
  flatFieldMetadataToValidate: Pick<
    UniversalFlatFieldMetadata,
    | 'name'
    | 'type'
    | 'universalIdentifier'
    | 'formula'
    | 'objectMetadataUniversalIdentifier'
    | 'isUnique'
    | 'isSearchable'
  >;
  existingFormula?: UniversalFlatFieldMetadata['formula'];
  universalFlatObjectMetadataMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        FormulaSourceUniversalFlatObjectMetadata &
          Pick<
            UniversalFlatObjectMetadata,
            'labelIdentifierFieldMetadataUniversalIdentifier'
          >
      >
    >;
  };
  universalFlatFieldMetadataMaps: FormulaSourceUniversalFlatFieldMetadataMaps;
  pendingUniversalFlatFieldMetadataMaps?: FormulaSourceUniversalFlatFieldMetadataMaps;
  isFormulaFieldEnabled: boolean;
}): FlatFieldMetadataValidationError[] => {
  if (!isDefined(formula)) {
    return [];
  }

  if (!isFormulaFieldMetadataType(type)) {
    return [
      {
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message: `Field type ${type} does not support formulas`,
        userFriendlyMessage: msg`This field type does not support formulas`,
        value: type,
      },
    ];
  }

  if (!isFieldMetadataFormulaEvaluationValid(formula.evaluation)) {
    return [
      {
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message: `Unknown formula evaluation "${formula.evaluation}": use QUERY_TIME, WRITE_TIME or STORED`,
        userFriendlyMessage: msg`Unknown formula evaluation: use QUERY_TIME, WRITE_TIME or STORED`,
        value: formula.evaluation,
      },
    ];
  }

  if (
    isDefined(formula?.tree) &&
    !isDefined(getFieldMetadataFormulaTree({ formula }))
  ) {
    return [
      {
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message:
          'Invalid formula: its tree is not an expression tree, write the formula as text instead',
        userFriendlyMessage: msg`Invalid formula: write it as text`,
        value: formula,
      },
    ];
  }

  if (!isFormulaFieldMetadata({ formula })) {
    return buildMissingExpressionErrors(formula);
  }

  const universalFlatObjectMetadata =
    universalFlatObjectMetadataMaps.byUniversalIdentifier[
      objectMetadataUniversalIdentifier
    ];

  if (!isDefined(universalFlatObjectMetadata)) {
    return [];
  }

  const errors: FlatFieldMetadataValidationError[] = [];

  if (isUnique) {
    errors.push({
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: 'A formula field cannot be unique',
      userFriendlyMessage: msg`A formula field cannot be unique`,
    });
  }

  if (isSearchable) {
    errors.push({
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: 'A formula field cannot be searchable',
      userFriendlyMessage: msg`A formula field cannot be searched`,
    });
  }

  if (
    universalFlatObjectMetadata.labelIdentifierFieldMetadataUniversalIdentifier ===
    universalIdentifier
  ) {
    errors.push({
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: 'The label identifier field cannot be a formula',
      userFriendlyMessage: msg`The field used as record label cannot be a formula`,
    });
  }

  const fields = buildFormulaFieldDescriptorsFromUniversalFlatEntityMaps({
    universalFlatObjectMetadata,
    universalFlatObjectMetadataMaps,
    universalFlatFieldMetadataMaps,
    pendingUniversalFlatFieldMetadatas: Object.values(
      pendingUniversalFlatFieldMetadataMaps?.byUniversalIdentifier ?? {},
    ).filter(isDefined),
  }).filter((formulaFieldDescriptor) => formulaFieldDescriptor.name !== name);
  const { expression, currencyCodeExpression } = printFieldMetadataFormula({
    formula,
    fields,
  });

  if (!isDefined(expression)) {
    return buildMissingExpressionErrors(formula);
  }

  // An existing formula stays editable when the flag is turned off; storing it as a tree or respacing it is no edit
  if (
    !isFormulaFieldEnabled &&
    (!isEqual(
      toCanonicalFormulaTexts({ expression, currencyCodeExpression }),
      toCanonicalFormulaTexts(
        printFieldMetadataFormula({
          formula: existingFormula,
          fields,
        }),
      ),
    ) ||
      getFieldMetadataFormulaEvaluation({ formula }) !==
        getFieldMetadataFormulaEvaluation({ formula: existingFormula }))
  ) {
    return [
      {
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message: 'Formula fields are not enabled for this workspace',
        userFriendlyMessage: msg`Formula fields are not enabled for this workspace`,
      },
    ];
  }

  const toInvalidFormulaError = ({
    errorMessage,
    value,
  }: {
    errorMessage: string;
    value: string;
  }): FlatFieldMetadataValidationError => ({
    code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
    message: `Invalid formula: ${errorMessage}`,
    userFriendlyMessage: msg`Invalid formula: ${errorMessage}`,
    value,
  });
  const syntaxErrors = [expression, currencyCodeExpression]
    .filter(isDefined)
    .flatMap((formulaExpression) => {
      const compilation = compileFormulaExpression({
        expression: formulaExpression,
        fields,
        // Left unset when the setter could not compile the formula, so it follows from the expression
        evaluation: formula?.evaluation,
      });

      return compilation.isValid
        ? []
        : [
            toInvalidFormulaError({
              errorMessage: compilation.errorMessage,
              value: formulaExpression,
            }),
          ];
    });

  if (errors.length > 0 || syntaxErrors.length > 0) {
    return [...errors, ...syntaxErrors];
  }

  // Nothing computes a formula saved as text; unchanged ones pass so fields already saved that way stay editable
  if (
    !isDefined(getFieldMetadataFormulaTree({ formula })) &&
    !isFieldMetadataFormulaUnchanged({ formula, existingFormula })
  ) {
    return [
      {
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message:
          'Invalid formula: it could not be compiled together with the formulas it reads',
        userFriendlyMessage: msg`Invalid formula: it could not be compiled together with the formulas it reads`,
        value: expression,
      },
    ];
  }

  const sqlCompilation = compileFormulaFieldToSql({
    fieldMetadataType: type,
    expression,
    currencyCodeExpression,
    selectEnumSqlType: 'text',
    resolveReference: buildFormulaSqlReferenceResolverFromDescriptors({
      fields,
    }),
    // Only the types are checked here, so any table stands for the related records
    resolveAggregationSource: (relationFieldName) => {
      const isToManyRelation = fields.some(
        (field) =>
          field.name === relationFieldName &&
          field.relationType === RelationType.ONE_TO_MANY,
      );

      if (!isToManyRelation) {
        return undefined;
      }

      return {
        tableSql: escapeIdentifier(relationFieldName),
        joinColumnName: 'id',
      };
    },
  });

  if (!sqlCompilation.isValid) {
    return [
      toInvalidFormulaError({
        errorMessage: sqlCompilation.errorMessage,
        value: expression,
      }),
    ];
  }

  if (
    doesFormulaFieldReadItself({
      universalIdentifier,
      formula,
      findFormula: (fieldUniversalIdentifier) =>
        (
          pendingUniversalFlatFieldMetadataMaps?.byUniversalIdentifier[
            fieldUniversalIdentifier
          ] ??
          universalFlatFieldMetadataMaps.byUniversalIdentifier[
            fieldUniversalIdentifier
          ]
        )?.formula,
    })
  ) {
    return [
      {
        code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
        message:
          'A formula cannot read its own value, directly or through other formulas',
        userFriendlyMessage: msg`A formula cannot read its own value, directly or through other formulas`,
        value: expression,
      },
    ];
  }

  const existingEvaluation = getFieldMetadataFormulaEvaluation({
    formula: existingFormula,
  });
  const evaluation = getFieldMetadataFormulaEvaluation({ formula });
  const isMadeLive =
    isDefined(existingEvaluation) &&
    existingEvaluation !== 'QUERY_TIME' &&
    evaluation === 'QUERY_TIME';
  // Also a plain field becoming a formula: formulas computed on write may already read it
  const isMovedToBackground =
    existingEvaluation !== 'STORED' && evaluation === 'STORED';
  const findReadingFormulaFieldNames = ({
    shouldKeepWriteTimeOnly,
  }: {
    shouldKeepWriteTimeOnly: boolean;
  }) =>
    Object.values({
      ...universalFlatFieldMetadataMaps.byUniversalIdentifier,
      ...pendingUniversalFlatFieldMetadataMaps?.byUniversalIdentifier,
    })
      .filter(isDefined)
      .filter(
        (readingField) =>
          readingField.universalIdentifier !== universalIdentifier &&
          (!shouldKeepWriteTimeOnly ||
            getFieldMetadataFormulaEvaluation(readingField) === 'WRITE_TIME') &&
          listFieldMetadataFormulaFieldNodes({
            formula: readingField.formula,
          }).some(
            ({ fieldUniversalIdentifier }) =>
              fieldUniversalIdentifier === universalIdentifier,
          ),
      )
      .map((readingField) => readingField.name);

  if (isMadeLive) {
    const readingFormulaFieldNames = findReadingFormulaFieldNames({
      shouldKeepWriteTimeOnly: false,
    });

    if (readingFormulaFieldNames.length > 0) {
      const readingFormulaFieldNamesText = readingFormulaFieldNames.join(', ');

      return [
        {
          code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
          message: `Other formulas read this one, so it must stay stored: ${readingFormulaFieldNamesText}`,
          userFriendlyMessage: msg`Other formulas read this one, so it must stay stored: ${readingFormulaFieldNamesText}`,
          value: readingFormulaFieldNames,
        },
      ];
    }
  }

  if (isMovedToBackground) {
    const readingFormulaFieldNames = findReadingFormulaFieldNames({
      shouldKeepWriteTimeOnly: true,
    });

    if (readingFormulaFieldNames.length > 0) {
      const readingFormulaFieldNamesText = readingFormulaFieldNames.join(', ');

      return [
        {
          code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
          message: `Formulas computed on save read this one, so it must stay computed on save: ${readingFormulaFieldNamesText}`,
          userFriendlyMessage: msg`Formulas computed on save read this one, so it must stay computed on save: ${readingFormulaFieldNamesText}`,
          value: readingFormulaFieldNames,
        },
      ];
    }
  }

  return [];
};
