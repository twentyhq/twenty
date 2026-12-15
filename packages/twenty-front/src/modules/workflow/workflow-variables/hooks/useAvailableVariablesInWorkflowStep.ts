import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useFlowOrThrow } from '@/workflow/hooks/useFlowOrThrow';
import { stepsOutputSchemaFamilySelector } from '@/workflow/states/selectors/stepsOutputSchemaFamilySelector';
import {
  type InputSchemaPropertyType,
  TRIGGER_STEP_ID,
} from 'twenty-shared/workflow';
import { workflowSelectedNodeComponentState } from '@/workflow/workflow-diagram/states/workflowSelectedNodeComponentState';
import { getPreviousSteps } from '@/workflow/workflow-steps/utils/getWorkflowPreviousSteps';
import { type StepOutputSchemaV2 } from '@/workflow/workflow-variables/types/StepOutputSchemaV2';
import { filterOutputSchema } from '@/workflow/workflow-variables/utils/filterOutputSchema';
import { shouldSuggestTestingStep } from '@/workflow/workflow-variables/utils/shouldSuggestTestingStep';
import { isDefined, isEmptyObject } from 'twenty-shared/utils';

export const useAvailableVariablesInWorkflowStep = ({
  shouldDisplayRecordFields,
  shouldDisplayRecordObjects,
  fieldTypesToExclude,
  recordListObjectMetadataIds,
}: {
  shouldDisplayRecordFields: boolean;
  shouldDisplayRecordObjects: boolean;
  fieldTypesToExclude?: InputSchemaPropertyType[];
  recordListObjectMetadataIds?: string[];
}): StepOutputSchemaV2[] => {
  const workflowSelectedNode = useAtomComponentStateValue(
    workflowSelectedNodeComponentState,
  );
  const flow = useFlowOrThrow();
  const steps = flow.steps ?? [];
  const currentStep = steps.find((step) => step.id === workflowSelectedNode);

  const previousStepIds: string[] = isDefined(currentStep)
    ? getPreviousSteps({ steps, currentStep }).map((step) => step.id)
    : [];

  const availableStepsOutputSchema: StepOutputSchemaV2[] =
    useAtomFamilySelectorValue(stepsOutputSchemaFamilySelector, {
      workflowVersionId: flow.workflowVersionId,
      stepIds: [TRIGGER_STEP_ID, ...previousStepIds],
    });

  const availableVariablesInWorkflowStep = availableStepsOutputSchema
    .map((stepOutputSchema) => {
      const outputSchema = filterOutputSchema({
        shouldDisplayRecordFields,
        shouldDisplayRecordObjects,
        outputSchema: stepOutputSchema.outputSchema,
        fieldTypesToExclude,
        recordListObjectMetadataIds,
      });

      if (
        !isDefined(outputSchema) ||
        (isEmptyObject(outputSchema) &&
          !shouldSuggestTestingStep({
            step: stepOutputSchema,
            currentPath: [],
          }))
      ) {
        return undefined;
      }

      return {
        id: stepOutputSchema.id,
        name: stepOutputSchema.name,
        icon: stepOutputSchema.icon,
        type: stepOutputSchema.type,
        outputSchema,
      };
    })
    .filter(isDefined);

  return availableVariablesInWorkflowStep;
};
