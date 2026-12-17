import { ViewFilterOperand, ViewSortDirection } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';

import {
  FieldMetadataException,
  FieldMetadataExceptionCode,
} from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FindRecordsStepToolInput } from 'src/modules/workflow/workflow-tools/tools/schemas/workflow-step-tool-input.schema';
import { resolveWorkflowStepFieldNames } from 'src/modules/workflow/workflow-tools/utils/resolve-workflow-step-field-names.util';

const FIELD_IDS_BY_OBJECT: Record<string, Record<string, string>> = {
  'company-object-id': { employees: 'employees-id', accountOwner: 'owner-id' },
  'workspace-member-object-id': { name: 'member-name-id' },
};

const buildMetadata = () => ({
  objectIdOrThrow: jest.fn(() => 'company-object-id'),
  fieldIdOrThrow: jest.fn(
    ({
      name,
      objectMetadataId,
    }: {
      name?: string | null;
      objectMetadataId: string;
    }) => {
      const fieldId = FIELD_IDS_BY_OBJECT[objectMetadataId]?.[name ?? ''];

      if (fieldId === undefined) {
        throw new FieldMetadataException(
          `Field "${name}" not found`,
          FieldMetadataExceptionCode.FIELD_METADATA_NOT_FOUND,
        );
      }

      return fieldId;
    },
  ),
  relationTargetObjectId: jest.fn(
    (fieldMetadataId: string | null | undefined) =>
      fieldMetadataId === 'owner-id' ? 'workspace-member-object-id' : undefined,
  ),
});

const buildFindRecordsStep = (
  input: Partial<FindRecordsStepToolInput['settings']['input']>,
): FindRecordsStepToolInput => ({
  id: 'step-id',
  name: 'Find companies',
  type: WorkflowActionType.FIND_RECORDS,
  valid: true,
  settings: {
    outputSchema: {},
    errorHandlingOptions: {
      retryOnFailure: { value: 0 },
      continueOnFailure: { value: false },
    },
    input: { objectName: 'company', ...input },
  },
});

describe('resolveWorkflowStepFieldNames', () => {
  it('should replace field names in filters and sorts with field ids', () => {
    const [step] = resolveWorkflowStepFieldNames({
      steps: [
        buildFindRecordsStep({
          filter: {
            recordFilters: [
              {
                fieldName: 'employees',
                operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
                value: '100',
              },
            ],
          },
          orderBy: {
            recordSorts: [
              { fieldName: 'employees', direction: ViewSortDirection.DESC },
            ],
          },
        }),
      ],
      metadata: buildMetadata(),
    });

    expect(step).toMatchObject({
      settings: {
        input: {
          filter: {
            recordFilters: [
              {
                fieldMetadataId: 'employees-id',
                operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
                value: '100',
              },
            ],
          },
          orderBy: {
            recordSorts: [
              {
                fieldMetadataId: 'employees-id',
                direction: ViewSortDirection.DESC,
              },
            ],
          },
        },
      },
    });
    expect(JSON.stringify(step)).not.toContain('fieldName');
  });

  it('should resolve a relation target field on the related object', () => {
    const [step] = resolveWorkflowStepFieldNames({
      steps: [
        buildFindRecordsStep({
          filter: {
            recordFilters: [
              {
                fieldName: 'accountOwner',
                relationTargetFieldName: 'name',
                operand: ViewFilterOperand.CONTAINS,
                value: 'Tim',
              },
            ],
          },
        }),
      ],
      metadata: buildMetadata(),
    });

    expect(step).toMatchObject({
      settings: {
        input: {
          filter: {
            recordFilters: [
              {
                fieldMetadataId: 'owner-id',
                relationTargetFieldMetadataId: 'member-name-id',
              },
            ],
          },
        },
      },
    });
  });

  it('should keep a field id sent alone and not look up the object', () => {
    const metadata = buildMetadata();

    const [step] = resolveWorkflowStepFieldNames({
      steps: [
        buildFindRecordsStep({
          filter: {
            recordFilters: [
              {
                fieldMetadataId: 'given-id',
                operand: ViewFilterOperand.IS,
                value: '1',
              },
            ],
          },
        }),
      ],
      metadata,
    });

    expect(step).toMatchObject({
      settings: {
        input: { filter: { recordFilters: [{ fieldMetadataId: 'given-id' }] } },
      },
    });
    expect(metadata.objectIdOrThrow).not.toHaveBeenCalled();
  });

  it('should accept a field id sent beside the name of the same field', () => {
    const [step] = resolveWorkflowStepFieldNames({
      steps: [
        buildFindRecordsStep({
          filter: {
            recordFilters: [
              {
                fieldMetadataId: 'employees-id',
                fieldName: 'employees',
                operand: ViewFilterOperand.IS,
                value: '1',
              },
            ],
          },
        }),
      ],
      metadata: buildMetadata(),
    });

    expect(step).toMatchObject({
      settings: {
        input: {
          filter: { recordFilters: [{ fieldMetadataId: 'employees-id' }] },
        },
      },
    });
  });

  it('should refuse a field id sent beside the name of another field', () => {
    expect(() =>
      resolveWorkflowStepFieldNames({
        steps: [
          buildFindRecordsStep({
            orderBy: {
              recordSorts: [
                {
                  fieldMetadataId: 'stale-id',
                  fieldName: 'employees',
                  direction: ViewSortDirection.ASC,
                },
              ],
            },
          }),
        ],
        metadata: buildMetadata(),
      }),
    ).toThrow(
      'fieldName "employees" and the id sent beside it name different fields',
    );
  });

  it('should refuse a relation target id sent beside the name of another field', () => {
    expect(() =>
      resolveWorkflowStepFieldNames({
        steps: [
          buildFindRecordsStep({
            filter: {
              recordFilters: [
                {
                  fieldName: 'accountOwner',
                  relationTargetFieldMetadataId: 'stale-id',
                  relationTargetFieldName: 'name',
                  operand: ViewFilterOperand.IS,
                  value: '1',
                },
              ],
            },
          }),
        ],
        metadata: buildMetadata(),
      }),
    ).toThrow(
      'relationTargetFieldName "name" and the id sent beside it name different fields',
    );
  });

  it('should refuse an unknown field name', () => {
    expect(() =>
      resolveWorkflowStepFieldNames({
        steps: [
          buildFindRecordsStep({
            orderBy: {
              recordSorts: [
                { fieldName: 'revenue', direction: ViewSortDirection.ASC },
              ],
            },
          }),
        ],
        metadata: buildMetadata(),
      }),
    ).toThrow('Field "revenue" not found');
  });

  it('should refuse a relation target field name on a field that is not a relation', () => {
    expect(() =>
      resolveWorkflowStepFieldNames({
        steps: [
          buildFindRecordsStep({
            filter: {
              recordFilters: [
                {
                  fieldName: 'employees',
                  relationTargetFieldName: 'name',
                  operand: ViewFilterOperand.IS,
                  value: '1',
                },
              ],
            },
          }),
        ],
        metadata: buildMetadata(),
      }),
    ).toThrow('is not a relation field');
  });
});
