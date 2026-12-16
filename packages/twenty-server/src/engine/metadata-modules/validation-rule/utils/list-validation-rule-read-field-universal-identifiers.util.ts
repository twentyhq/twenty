/* @license Enterprise */

import { type StoredExpressionTree } from 'twenty-shared/types';
import {
  isDefined,
  listStoredExpressionTreeFieldNodes,
} from 'twenty-shared/utils';

export const listValidationRuleReadFieldUniversalIdentifiers = ({
  tree,
}: {
  tree: StoredExpressionTree | null;
}): string[] =>
  listStoredExpressionTreeFieldNodes({ tree }).flatMap(
    ({ fieldUniversalIdentifier, relationFieldUniversalIdentifier }) =>
      [relationFieldUniversalIdentifier, fieldUniversalIdentifier].filter(
        isDefined,
      ),
  );
