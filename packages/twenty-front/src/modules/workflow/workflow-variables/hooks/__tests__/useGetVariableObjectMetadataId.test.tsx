import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';
import { getStepOutputSchemaFamilyStateKey } from '@/workflow/utils/getStepOutputSchemaFamilyStateKey';
import { useGetVariableObjectMetadataId } from '@/workflow/workflow-variables/hooks/useGetVariableObjectMetadataId';
import { stepsOutputSchemaFamilyState } from '@/workflow/workflow-variables/states/stepsOutputSchemaFamilyState';
import { type StepOutputSchemaV2 } from '@/workflow/workflow-variables/types/StepOutputSchemaV2';

const WORKFLOW_VERSION_ID = 'workflow-version-id';

jest.mock('@/workflow/hooks/useWorkflowVersionIdOrThrow', () => ({
  useWorkflowVersionIdOrThrow: () => 'workflow-version-id',
}));

const companyRecordSchema = {
  object: { objectMetadataId: 'company-metadata-id', label: 'Company' },
  fields: {
    name: {
      isLeaf: true,
      type: 'TEXT',
      label: 'Name',
      value: 'Acme',
      fieldMetadataId: 'company-name-metadata-id',
      isCompositeSubField: false,
    },
  },
  _outputSchemaType: 'RECORD',
};

const STEP_OUTPUT_SCHEMAS: StepOutputSchemaV2[] = [
  {
    id: 'create-company',
    name: 'Create Company',
    type: 'CREATE_RECORD',
    outputSchema: companyRecordSchema,
  } as StepOutputSchemaV2,
  {
    id: 'search-companies',
    name: 'Search Companies',
    type: 'FIND_RECORDS',
    outputSchema: {
      first: { isLeaf: false, label: 'First', value: companyRecordSchema },
      all: {
        isLeaf: true,
        type: 'array',
        label: 'All Companies',
        value: [],
        objectMetadataId: 'company-metadata-id',
      },
      totalCount: { isLeaf: true, type: 'number', label: 'Total', value: 1 },
    },
  } as StepOutputSchemaV2,
];

const renderGetVariableObjectMetadataId = () => {
  const store = createStore();

  STEP_OUTPUT_SCHEMAS.forEach((stepOutputSchema) =>
    store.set(
      stepsOutputSchemaFamilyState.atomFamily(
        getStepOutputSchemaFamilyStateKey(
          WORKFLOW_VERSION_ID,
          stepOutputSchema.id,
        ),
      ),
      stepOutputSchema,
    ),
  );

  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );

  return renderHook(() => useGetVariableObjectMetadataId(), { wrapper }).result
    .current;
};

describe('useGetVariableObjectMetadataId', () => {
  it('returns the object of a record variable', () => {
    const getVariableObjectMetadataId = renderGetVariableObjectMetadataId();

    expect(getVariableObjectMetadataId('{{create-company.id}}')).toBe(
      'company-metadata-id',
    );
  });

  it('returns the object of a record list variable', () => {
    const getVariableObjectMetadataId = renderGetVariableObjectMetadataId();

    expect(getVariableObjectMetadataId('{{search-companies.all}}')).toBe(
      'company-metadata-id',
    );
  });

  it('returns null for a variable that is not a record', () => {
    const getVariableObjectMetadataId = renderGetVariableObjectMetadataId();

    expect(getVariableObjectMetadataId('{{create-company.name}}')).toBeNull();
  });

  it('returns null for a step without an output schema', () => {
    const getVariableObjectMetadataId = renderGetVariableObjectMetadataId();

    expect(getVariableObjectMetadataId('{{unknown-step.id}}')).toBeNull();
  });
});
