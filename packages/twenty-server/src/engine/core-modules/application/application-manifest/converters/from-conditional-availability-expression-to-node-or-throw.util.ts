import {
  type ConditionalEvaluationMetadataName,
  type ConditionalEvaluationNode,
  parseConditionalEvaluationExpression,
} from 'twenty-shared/conditional-evaluation';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type ExistingApplicationState } from 'src/engine/core-modules/application/application-manifest/types/existing-application-state.type';
import { isSavedExpressionTreeRenamedFromManifest } from 'src/engine/core-modules/application/application-manifest/utils/is-saved-expression-tree-renamed-from-manifest.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const fromConditionalAvailabilityExpressionToNodeOrThrow = ({
  expression,
  metadataName,
  fields,
  entityLabel,
  savedConditionalAvailability,
  existingApplicationState,
}: {
  expression: string | undefined;
  metadataName: ConditionalEvaluationMetadataName;
  fields: ExpressionFieldDescriptor[] | undefined;
  entityLabel: string;
  savedConditionalAvailability: ConditionalEvaluationNode | null | undefined;
  existingApplicationState: ExistingApplicationState | undefined;
}): ConditionalEvaluationNode | null => {
  const parseResult = parseConditionalEvaluationExpression({
    expression,
    metadataName,
    fields,
  });

  if (parseResult.isValid) {
    return parseResult.node;
  }

  if (
    isDefined(expression) &&
    isDefined(savedConditionalAvailability) &&
    isDefined(existingApplicationState) &&
    isSavedExpressionTreeRenamedFromManifest({
      manifestExpression: expression,
      savedTree: savedConditionalAvailability,
      ownerFlatApplication: existingApplicationState.ownerFlatApplication,
      existingAllFlatEntityMaps:
        existingApplicationState.existingAllFlatEntityMaps,
    })
  ) {
    return savedConditionalAvailability;
  }

  throw new ApplicationException(
    `${metadataName} "${entityLabel}" has an invalid visibility rule: ${parseResult.errorMessage}`,
    ApplicationExceptionCode.INVALID_INPUT,
  );
};
