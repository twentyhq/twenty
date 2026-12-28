/* @license Enterprise */

import { msg } from '@lingui/core/macro';
import { type ExpressionNode } from 'twenty-shared/expression';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { buildValidationRuleFieldDescriptors } from 'src/engine/metadata-modules/validation-rule/utils/build-validation-rule-field-descriptors.util';
import { compileValidationRuleTree } from 'src/engine/metadata-modules/validation-rule/utils/compile-validation-rule-tree.util';
import { listComputedOnReadFieldsReadByValidationRule } from 'src/engine/metadata-modules/validation-rule/utils/list-computed-on-read-fields-read-by-validation-rule.util';
import {
  ValidationRuleException,
  ValidationRuleExceptionCode,
} from 'src/engine/metadata-modules/validation-rule/validation-rule.exception';

// An inactive rule only has to parse: it is compiled when activated
export const compileValidationRuleTreeOrThrow = ({
  expression,
  isActive,
  objectMetadataId,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  expression: string;
  isActive: boolean;
  objectMetadataId: string;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): ExpressionNode => {
  const compilation = compileValidationRuleTree({
    expression,
    fields: buildValidationRuleFieldDescriptors({
      objectMetadataId,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }),
    isParseOnly: !isActive,
  });

  if (!compilation.isValid) {
    const { errorMessage } = compilation;

    throw new ValidationRuleException(
      errorMessage,
      ValidationRuleExceptionCode.INVALID_VALIDATION_RULE_EXPRESSION,
      {
        userFriendlyMessage: msg`Invalid validation rule expression: ${errorMessage}`,
      },
    );
  }

  const [computedOnReadField] = listComputedOnReadFieldsReadByValidationRule({
    tree: compilation.tree,
    fieldByUniversalIdentifier: flatFieldMetadataMaps.byUniversalIdentifier,
  });

  if (isActive && isDefined(computedOnReadField)) {
    const { name: fieldName, label: fieldLabel } = computedOnReadField;

    throw new ValidationRuleException(
      `"${fieldName}" is a formula computed on read, which a validation rule cannot use. Write its expression in the rule, or compute it on save.`,
      ValidationRuleExceptionCode.INVALID_VALIDATION_RULE_EXPRESSION,
      {
        userFriendlyMessage: msg`"${fieldLabel}" is a formula computed on read, which a validation rule cannot use. Write its expression in the rule, or compute it on save.`,
      },
    );
  }

  return compilation.tree;
};
