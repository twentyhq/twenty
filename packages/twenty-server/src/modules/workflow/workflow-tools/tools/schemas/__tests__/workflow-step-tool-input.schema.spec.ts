import { ViewFilterOperand } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { workflowStepToolInputSchema } from 'src/modules/workflow/workflow-tools/tools/schemas/workflow-step-tool-input.schema';

const buildFindRecordsStep = (recordFilter: Record<string, string>) => ({
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  name: 'Find companies',
  type: WorkflowActionType.FIND_RECORDS,
  valid: true,
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
    input: {
      objectName: 'company',
      filter: {
        recordFilters: [
          {
            operand: ViewFilterOperand.CONTAINS,
            value: 'Tim',
            ...recordFilter,
          },
        ],
      },
    },
  },
});

describe('workflowStepToolInputSchema', () => {
  it.each([
    { fieldName: 'employees', fieldMetadataId: 'employees-id' },
    {
      fieldName: 'accountOwner',
      relationTargetFieldName: 'name',
      relationTargetFieldMetadataId: 'member-name-id',
    },
  ])('should refuse a field sent both by name and by id', (recordFilter) => {
    const result = workflowStepToolInputSchema.safeParse(
      buildFindRecordsStep(recordFilter),
    );

    expect(result.error?.issues.map(({ message }) => message)).toEqual([
      'Send the field by name or by id, not both.',
    ]);
  });
});
