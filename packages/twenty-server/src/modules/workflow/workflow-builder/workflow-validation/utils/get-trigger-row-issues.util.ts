import { isDefined } from 'twenty-shared/utils';
import {
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { deriveWorkflowTriggerRowSettings } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-workflow-version.util';
import { describeWorkflowTriggerDerivationFailure } from 'src/engine/metadata-modules/flat-trigger/utils/describe-workflow-trigger-derivation-failure.util';
import { isWorkflowAutomatedTrigger } from 'src/engine/metadata-modules/flat-trigger/utils/is-workflow-automated-trigger.util';
import { type WorkflowValidationContext } from 'src/modules/workflow/workflow-builder/workflow-validation/types/workflow-validation-context.type';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

// An active version fires through the trigger row derived from it, so one that derives none would never run
export const getTriggerRowIssues = ({
  trigger,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  application,
}: {
  trigger: WorkflowTrigger;
} & Pick<
  WorkflowValidationContext,
  'flatObjectMetadataMaps' | 'flatFieldMetadataMaps' | 'application'
>): WorkflowValidationIssue[] => {
  const applicationUniversalIdentifier =
    application?.applicationUniversalIdentifier;

  if (
    !isDefined(application) ||
    !isDefined(applicationUniversalIdentifier) ||
    !isWorkflowAutomatedTrigger(trigger)
  ) {
    return [];
  }

  const derivation = deriveWorkflowTriggerRowSettings({
    trigger,
    applicationUniversalIdentifier,
    lookup: {
      objectMaps: [flatObjectMetadataMaps],
      fieldMaps: [flatFieldMetadataMaps],
      eventMaps: [application.flatEventMetadataMaps],
    },
  });

  if (!('failure' in derivation)) {
    return [];
  }

  return describeWorkflowTriggerDerivationFailure({
    failure: derivation.failure,
    trigger,
  }).map((problem) => ({
    severity: 'error',
    stepId: TRIGGER_STEP_ID,
    ...problem,
  }));
};
