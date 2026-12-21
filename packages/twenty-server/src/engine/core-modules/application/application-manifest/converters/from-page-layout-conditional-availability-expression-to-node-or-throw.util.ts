import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fromConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-expression-to-node-or-throw.util';
import { fromConditionalAvailabilityNodeToExpression } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-node-to-expression.util';
import { isSavedExpressionTreeRenamedFromManifest } from 'src/engine/core-modules/application/application-manifest/utils/is-saved-expression-tree-renamed-from-manifest.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

export const fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow = ({
  expression,
  metadataName,
  fields,
  entityLabel,
  savedConditionalAvailability,
  ownerFlatApplication,
  existingAllFlatEntityMaps,
}: {
  expression: string | undefined;
  metadataName: Extract<
    ConditionalEvaluationMetadataName,
    'pageLayoutTab' | 'pageLayoutWidget' | 'viewField'
  >;
  fields: ExpressionFieldDescriptor[] | undefined;
  entityLabel: string;
  savedConditionalAvailability: ConditionalEvaluationNode | null | undefined;
  ownerFlatApplication: Pick<FlatApplication, 'id'>;
  existingAllFlatEntityMaps: Pick<AllFlatEntityMaps, 'flatFieldMetadataMaps'>;
}): ConditionalEvaluationNode | null => {
  const parseResult = parseConditionalEvaluationExpression({
    expression,
    metadataName,
    fields,
  });

  if (parseResult.isValid) {
    return parseResult.node;
  }

  const isManifestRuleTheSavedRuleWithOldFieldNames =
    isDefined(expression) &&
    isDefined(fields) &&
    isDefined(savedConditionalAvailability) &&
    isSavedExpressionTreeRenamedFromManifest({
      manifestExpression: expression,
      savedTree: savedConditionalAvailability,
      fieldsAfterSync: fields,
      ownerFlatApplication,
      existingAllFlatEntityMaps,
    }) &&
    parseConditionalEvaluationExpression({
      expression: fromConditionalAvailabilityNodeToExpression({
        node: savedConditionalAvailability,
        fields,
      }),
      metadataName,
      fields,
    }).isValid;

  return isManifestRuleTheSavedRuleWithOldFieldNames
    ? savedConditionalAvailability
    : fromConditionalAvailabilityExpressionToNodeOrThrow({
        expression,
        metadataName,
        fields,
        entityLabel,
      });
};
