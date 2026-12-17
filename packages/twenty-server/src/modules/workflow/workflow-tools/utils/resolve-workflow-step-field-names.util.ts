import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
import {
  FieldMetadataException,
  FieldMetadataExceptionCode,
} from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import {
  type FindRecordsStepToolInput,
  type WorkflowStepToolInput,
} from 'src/modules/workflow/workflow-tools/tools/schemas/workflow-step-tool-input.schema';

type MetadataReferences = Pick<
  Awaited<ReturnType<MetadataReferenceResolverService['load']>>,
  'objectIdOrThrow' | 'fieldIdOrThrow' | 'relationTargetObjectId'
>;

type RecordFilterToolInput = NonNullable<
  NonNullable<
    FindRecordsStepToolInput['settings']['input']['filter']
  >['recordFilters']
>[number];

type RecordSortToolInput = NonNullable<
  NonNullable<
    FindRecordsStepToolInput['settings']['input']['orderBy']
  >['recordSorts']
>[number];

// Called only when a name has to be looked up, so a step written with ids alone needs no valid objectName here
type ObjectMetadataIdGetter = () => string;

// get_workflow returns ids, so an edit may add a name beside a stale id: refuse rather than keep either silently
const resolveFieldIdOrThrow = ({
  fieldMetadataId,
  fieldName,
  resolveName,
  argumentName,
}: {
  fieldMetadataId: string | undefined;
  fieldName: string | undefined;
  resolveName: (name: string | undefined) => string;
  argumentName: string;
}) => {
  if (!isNonEmptyString(fieldName)) {
    return isDefined(fieldMetadataId)
      ? fieldMetadataId
      : resolveName(fieldName);
  }

  const resolvedFieldMetadataId = resolveName(fieldName);

  if (
    isDefined(fieldMetadataId) &&
    fieldMetadataId !== resolvedFieldMetadataId
  ) {
    throw new FieldMetadataException(
      `${argumentName} "${fieldName}" and the id sent beside it name different fields. Send only ${argumentName}.`,
      FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
    );
  }

  return resolvedFieldMetadataId;
};

const resolveFieldId = ({
  fieldMetadataId,
  fieldName,
  getObjectMetadataId,
  metadata,
}: {
  fieldMetadataId: string | undefined;
  fieldName: string | undefined;
  getObjectMetadataId: ObjectMetadataIdGetter;
  metadata: MetadataReferences;
}) =>
  resolveFieldIdOrThrow({
    fieldMetadataId,
    fieldName,
    argumentName: 'fieldName',
    resolveName: (name) =>
      metadata.fieldIdOrThrow({
        name,
        objectMetadataId: getObjectMetadataId(),
      }),
  });

const resolveRecordFilter = ({
  recordFilter,
  getObjectMetadataId,
  metadata,
}: {
  recordFilter: RecordFilterToolInput;
  getObjectMetadataId: ObjectMetadataIdGetter;
  metadata: MetadataReferences;
}) => {
  const { fieldName, relationTargetFieldName, ...rest } = recordFilter;

  const fieldMetadataId = resolveFieldId({
    fieldMetadataId: rest.fieldMetadataId,
    fieldName,
    getObjectMetadataId,
    metadata,
  });

  if (!isNonEmptyString(relationTargetFieldName)) {
    return { ...rest, fieldMetadataId };
  }

  const relationTargetObjectMetadataId =
    metadata.relationTargetObjectId(fieldMetadataId);

  if (!isDefined(relationTargetObjectMetadataId)) {
    throw new FieldMetadataException(
      `relationTargetFieldName is set, but "${fieldName ?? fieldMetadataId}" is not a relation field.`,
      FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
    );
  }

  return {
    ...rest,
    fieldMetadataId,
    relationTargetFieldMetadataId: resolveFieldIdOrThrow({
      fieldMetadataId: rest.relationTargetFieldMetadataId ?? undefined,
      fieldName: relationTargetFieldName,
      argumentName: 'relationTargetFieldName',
      resolveName: (name) =>
        metadata.fieldIdOrThrow({
          name,
          objectMetadataId: relationTargetObjectMetadataId,
          argumentName: 'relationTargetFieldName',
        }),
    }),
  };
};

const resolveRecordSort = ({
  recordSort,
  getObjectMetadataId,
  metadata,
}: {
  recordSort: RecordSortToolInput;
  getObjectMetadataId: ObjectMetadataIdGetter;
  metadata: MetadataReferences;
}) => {
  const { fieldName, ...rest } = recordSort;

  return {
    ...rest,
    fieldMetadataId: resolveFieldId({
      fieldMetadataId: rest.fieldMetadataId,
      fieldName,
      getObjectMetadataId,
      metadata,
    }),
  };
};

const resolveFindRecordsStep = ({
  step,
  metadata,
}: {
  step: FindRecordsStepToolInput;
  metadata: MetadataReferences;
}) => {
  const { input } = step.settings;

  const getObjectMetadataId = () =>
    metadata.objectIdOrThrow({
      name: input.objectName,
      argumentName: 'objectName',
    });

  return {
    ...step,
    settings: {
      ...step.settings,
      input: {
        ...input,
        filter: isDefined(input.filter)
          ? {
              ...input.filter,
              recordFilters: input.filter.recordFilters?.map((recordFilter) =>
                resolveRecordFilter({
                  recordFilter,
                  getObjectMetadataId,
                  metadata,
                }),
              ),
            }
          : undefined,
        orderBy: isDefined(input.orderBy)
          ? {
              ...input.orderBy,
              recordSorts: input.orderBy.recordSorts?.map((recordSort) =>
                resolveRecordSort({
                  recordSort,
                  getObjectMetadataId,
                  metadata,
                }),
              ),
            }
          : undefined,
      },
    },
  };
};

export const resolveWorkflowStepFieldNames = ({
  steps,
  metadata,
}: {
  steps: WorkflowStepToolInput[];
  metadata: MetadataReferences;
}) =>
  steps.map((step) =>
    step.type === 'FIND_RECORDS'
      ? resolveFindRecordsStep({ step, metadata })
      : step,
  );
