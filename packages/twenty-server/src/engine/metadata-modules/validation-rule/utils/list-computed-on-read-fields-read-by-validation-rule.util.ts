/* @license Enterprise */

import { type StoredExpressionTree } from 'twenty-shared/types';
import {
  isDefined,
  isQueryTimeFormulaFieldMetadata,
} from 'twenty-shared/utils';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { listValidationRuleReadFieldUniversalIdentifiers } from 'src/engine/metadata-modules/validation-rule/utils/list-validation-rule-read-field-universal-identifiers.util';

export const listComputedOnReadFieldsReadByValidationRule = <
  TField extends Pick<FlatFieldMetadata, 'formula'>,
>({
  tree,
  fieldByUniversalIdentifier,
}: {
  tree: StoredExpressionTree | null;
  fieldByUniversalIdentifier: Partial<Record<string, TField>>;
}): TField[] =>
  listValidationRuleReadFieldUniversalIdentifiers({ tree })
    .map(
      (fieldUniversalIdentifier) =>
        fieldByUniversalIdentifier[fieldUniversalIdentifier],
    )
    .filter(isDefined)
    .filter(isQueryTimeFormulaFieldMetadata);
