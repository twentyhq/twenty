import { ViewFilterOperand, ViewSortDirection } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { WorkflowActionType } from 'twenty-shared/workflow';

import {
  FieldMetadataException,
  FieldMetadataExceptionCode,
} from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import {
  type FindRecordsStepToolInput,
  workflowStepToolInputSchema,
} from 'src/modules/workflow/workflow-tools/tools/schemas/workflow-step-tool-input.schema';
import { resolveFindRecordsStepFieldNamesOrThrow } from 'src/modules/workflow/workflow-tools/utils/resolve-find-records-step-field-names-or-throw.util';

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

      if (!isDefined(fieldId)) {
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

const buildFilterStep = (
  recordFilter: Partial<
    NonNullable<
      NonNullable<
        FindRecordsStepToolInput['settings']['input']['filter']
      >['recordFilters']
    >[number]
  >,
) =>
  buildFindRecordsStep({
    filter: {
      recordFilters: [
        { operand: ViewFilterOperand.CONTAINS, value: 'Tim', ...recordFilter },
      ],
    },
  });

describe('resolveFindRecordsStepFieldNamesOrThrow', () => {
  it('should replace field names in filters and sorts with field ids', () => {
    const step = resolveFindRecordsStepFieldNamesOrThrow({
      step: buildFindRecordsStep({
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
      metadata: buildMetadata(),
    });

    expect(step.settings.input.filter?.recordFilters).toEqual([
      {
        fieldMetadataId: 'employees-id',
        operand: ViewFilterOperand.GREATER_THAN_OR_EQUAL,
        value: '100',
      },
    ]);
    expect(step.settings.input.orderBy?.recordSorts).toEqual([
      { fieldMetadataId: 'employees-id', direction: ViewSortDirection.DESC },
    ]);
  });

  it('should resolve a relation target field on the related object', () => {
    const step = resolveFindRecordsStepFieldNamesOrThrow({
      step: buildFilterStep({
        fieldName: 'accountOwner',
        relationTargetFieldName: 'name',
      }),
      metadata: buildMetadata(),
    });

    expect(step.settings.input.filter?.recordFilters?.[0]).toMatchObject({
      fieldMetadataId: 'owner-id',
      relationTargetFieldMetadataId: 'member-name-id',
    });
  });

  it('should keep a field id sent alone and not look up the object', () => {
    const metadata = buildMetadata();

    const step = resolveFindRecordsStepFieldNamesOrThrow({
      step: buildFilterStep({ fieldMetadataId: 'given-id' }),
      metadata,
    });

    expect(step.settings.input.filter?.recordFilters?.[0]).toMatchObject({
      fieldMetadataId: 'given-id',
    });
    expect(metadata.objectIdOrThrow).not.toHaveBeenCalled();
  });

  it('should refuse an unknown field name', () => {
    expect(() =>
      resolveFindRecordsStepFieldNamesOrThrow({
        step: buildFilterStep({ fieldName: 'unknown' }),
        metadata: buildMetadata(),
      }),
    ).toThrow('Field "unknown" not found');
  });

  it('should refuse a relation target field name on a field that is not a relation', () => {
    expect(() =>
      resolveFindRecordsStepFieldNamesOrThrow({
        step: buildFilterStep({
          fieldName: 'employees',
          relationTargetFieldName: 'name',
        }),
        metadata: buildMetadata(),
      }),
    ).toThrow('"employees" is not a relation field');
  });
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
    const result = workflowStepToolInputSchema.safeParse({
      ...buildFilterStep(recordFilter),
      id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    });

    expect(result.error?.issues.map(({ message }) => message)).toEqual([
      'Send the field by name or by id, not both.',
    ]);
  });
});
