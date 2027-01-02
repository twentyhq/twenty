import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import {
  type WorkflowStep,
  type WorkflowTrigger,
  type WorkflowVersion,
} from '@/workflow/types/Workflow';
import { getStepOutputSchemaFamilyStateKey } from '@/workflow/utils/getStepOutputSchemaFamilyStateKey';
import { getWorkflowStepDisplayName } from '@/workflow/utils/getWorkflowStepDisplayName';
import { getActionIcon } from '@/workflow/workflow-steps/workflow-actions/utils/getActionIcon';
import { getTriggerDefaultLabel } from '@/workflow/workflow-trigger/utils/getTriggerDefaultLabel';
import { getTriggerIcon } from '@/workflow/workflow-trigger/utils/getTriggerIcon';
import { shouldRecomputeOutputSchemaFamilyState } from '@/workflow/workflow-variables/states/shouldRecomputeOutputSchemaFamilyState';
import { stepsOutputSchemaFamilyState } from '@/workflow/workflow-variables/states/stepsOutputSchemaFamilyState';
import { stepsOutputSchemaLocaleFamilyState } from '@/workflow/workflow-variables/states/stepsOutputSchemaLocaleFamilyState';
import {
  type OutputSchemaV2,
  type StepOutputSchemaV2,
} from '@/workflow/workflow-variables/types/StepOutputSchemaV2';
import { computeStepOutputSchema } from '@/workflow/workflow-variables/utils/generate/computeStepOutputSchema';
import { resolvePersistedStepOutputSchema } from '@/workflow/workflow-variables/utils/resolvePersistedStepOutputSchema';
import { translatePersistedOutputSchemaLabels } from '@/workflow/workflow-variables/utils/translatePersistedOutputSchemaLabels';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  isBaseOutputSchemaV2,
  isOutputSchemaPersisted,
  TRIGGER_STEP_ID,
} from 'twenty-shared/workflow';
import { useToast } from 'twenty-ui/components/feedback';
import { ComputeStepOutputSchemaDocument } from '~/generated/graphql';

export const useStepsOutputSchema = () => {
  const store = useStore();
  const client = useApolloCoreClient();
  const { enqueueToast } = useToast();
  const { i18n } = useLingui();

  const populateStepsOutputSchema = useCallback(
    (workflowVersion: WorkflowVersion) => {
      const objectMetadataItems = store.get(objectMetadataItemsSelector.atom);
      const locale = i18n.locale;

      const isComputedInLocale = (stepKey: string) =>
        store.get(stepsOutputSchemaLocaleFamilyState.atomFamily(stepKey)) ===
        locale;

      const storeOutputSchemaIfStale = ({
        step,
        ...displayedStep
      }: Omit<StepOutputSchemaV2, 'type' | 'outputSchema'> & {
        step: WorkflowStep | WorkflowTrigger;
      }): StepOutputSchemaV2 | undefined => {
        const stepKey = getStepOutputSchemaFamilyStateKey(
          workflowVersion.id,
          displayedStep.id,
        );

        const shouldRecompute = store.get(
          shouldRecomputeOutputSchemaFamilyState.atomFamily(stepKey),
        );

        if (!shouldRecompute && isComputedInLocale(stepKey)) {
          return undefined;
        }

        const outputSchema = isOutputSchemaPersisted(step.type)
          ? resolvePersistedStepOutputSchema({
              stepType: step.type,
              settings: step.settings,
            })
          : computeStepOutputSchema({ step, objectMetadataItems });

        const stepOutputSchema: StepOutputSchemaV2 = {
          ...displayedStep,
          type: step.type,
          outputSchema: (outputSchema ?? {}) as OutputSchemaV2,
        };

        store.set(
          stepsOutputSchemaFamilyState.atomFamily(stepKey),
          stepOutputSchema,
        );
        store.set(
          stepsOutputSchemaLocaleFamilyState.atomFamily(stepKey),
          locale,
        );
        store.set(
          shouldRecomputeOutputSchemaFamilyState.atomFamily(stepKey),
          false,
        );

        return stepOutputSchema;
      };

      workflowVersion.steps?.forEach((step) => {
        const stepOutputSchema = storeOutputSchemaIfStale({
          step,
          id: step.id,
          name: getWorkflowStepDisplayName({
            name: step.name,
            type: step.type,
          }),
          icon: getActionIcon(step.type),
          objectName: (step.settings?.input as { objectName?: string })
            ?.objectName,
        });

        if (step.type !== 'ITERATOR' || !isDefined(stepOutputSchema)) {
          return;
        }

        void client
          .mutate({
            mutation: ComputeStepOutputSchemaDocument,
            variables: {
              input: { coreWorkflowVersionId: workflowVersion.id, step },
            },
          })
          .then(({ data }) => {
            const outputSchema = data?.computeStepOutputSchema;
            const schemaState = stepsOutputSchemaFamilyState.atomFamily(
              getStepOutputSchemaFamilyStateKey(workflowVersion.id, step.id),
            );
            if (
              store.get(schemaState) === stepOutputSchema &&
              isBaseOutputSchemaV2(outputSchema)
            ) {
              store.set(schemaState, {
                ...stepOutputSchema,
                outputSchema: translatePersistedOutputSchemaLabels({
                  stepType: step.type,
                  outputSchema,
                }),
              });
            }
          })
          .catch((error: Error) => {
            enqueueToast(getToastOptionsFromError({ error }));
          });
      });

      const trigger = workflowVersion.trigger;

      if (isDefined(trigger)) {
        storeOutputSchemaIfStale({
          step: trigger,
          id: TRIGGER_STEP_ID,
          name: getWorkflowStepDisplayName({
            name: trigger.name ?? getTriggerDefaultLabel(trigger),
            type: trigger.type,
          }),
          icon: getTriggerIcon(trigger),
        });
      }
    },
    [store, client, enqueueToast, i18n.locale],
  );

  const markStepForRecomputation = useCallback(
    ({
      stepId,
      workflowVersionId,
    }: {
      stepId: string;
      workflowVersionId: string;
    }) => {
      const stepKey = getStepOutputSchemaFamilyStateKey(
        workflowVersionId,
        stepId,
      );
      store.set(
        shouldRecomputeOutputSchemaFamilyState.atomFamily(stepKey),
        true,
      );
    },
    [store],
  );

  const deleteStepsOutputSchema = useCallback(
    ({
      stepIds,
      workflowVersionId,
    }: {
      stepIds: string[];
      workflowVersionId: string;
    }) => {
      stepIds.forEach((stepId) => {
        const stepKey = getStepOutputSchemaFamilyStateKey(
          workflowVersionId,
          stepId,
        );
        store.set(stepsOutputSchemaFamilyState.atomFamily(stepKey), null);
        store.set(
          shouldRecomputeOutputSchemaFamilyState.atomFamily(stepKey),
          true,
        );
      });
    },
    [store],
  );

  return {
    populateStepsOutputSchema,
    markStepForRecomputation,
    deleteStepsOutputSchema,
  };
};
