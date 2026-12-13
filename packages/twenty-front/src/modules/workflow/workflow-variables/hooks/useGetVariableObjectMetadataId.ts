import { useWorkflowVersionIdOrThrow } from '@/workflow/hooks/useWorkflowVersionIdOrThrow';
import { getStepOutputSchemaFamilyStateKey } from '@/workflow/utils/getStepOutputSchemaFamilyStateKey';
import { stepsOutputSchemaFamilyState } from '@/workflow/workflow-variables/states/stepsOutputSchemaFamilyState';
import { searchVariableThroughOutputSchemaV2 } from '@/workflow/workflow-variables/utils/searchVariableThroughOutputSchemaV2';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { extractRawVariableNamePart } from 'twenty-shared/workflow';

export const useGetVariableObjectMetadataId = () => {
  const store = useStore();
  const workflowVersionId = useWorkflowVersionIdOrThrow();

  return useCallback(
    (rawVariableName: string): string | null => {
      const stepOutputSchema = store.get(
        stepsOutputSchemaFamilyState.atomFamily(
          getStepOutputSchemaFamilyStateKey(
            workflowVersionId,
            extractRawVariableNamePart({ rawVariableName, part: 'stepId' }),
          ),
        ),
      );

      if (!isDefined(stepOutputSchema)) {
        return null;
      }

      return (
        searchVariableThroughOutputSchemaV2({
          stepOutputSchema,
          stepType: stepOutputSchema.type,
          rawVariableName,
          isFullRecord: true,
        }).objectMetadataId ?? null
      );
    },
    [store, workflowVersionId],
  );
};
