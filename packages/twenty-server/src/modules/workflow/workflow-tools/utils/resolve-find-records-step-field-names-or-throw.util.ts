import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataReferenceResolverService } from 'src/engine/core-modules/tool-provider/services/metadata-reference-resolver.service';
import {
  FieldMetadataException,
  FieldMetadataExceptionCode,
} from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FindRecordsStepToolInput } from 'src/modules/workflow/workflow-tools/tools/schemas/workflow-step-tool-input.schema';

type MetadataReferences = Pick<
  Awaited<ReturnType<MetadataReferenceResolverService['load']>>,
  'objectIdOrThrow' | 'fieldIdOrThrow' | 'relationTargetObjectId'
>;

export const resolveFindRecordsStepFieldNamesOrThrow = ({
  step,
  metadata,
}: {
  step: FindRecordsStepToolInput;
  metadata: MetadataReferences;
}) => {
  const { input } = step.settings;

  // Looked up only for a name, so a step written with ids alone needs no valid objectName here
  const resolveFieldIdOrThrow = ({
    fieldMetadataId,
    fieldName,
  }: {
    fieldMetadataId?: string;
    fieldName?: string;
  }) =>
    fieldMetadataId ??
    metadata.fieldIdOrThrow({
      name: fieldName,
      objectMetadataId: metadata.objectIdOrThrow({
        name: input.objectName,
        argumentName: 'objectName',
      }),
    });

  const recordFilters = input.filter?.recordFilters?.map(
    ({ fieldName, relationTargetFieldName, ...recordFilter }) => {
      const fieldMetadataId = resolveFieldIdOrThrow({
        fieldMetadataId: recordFilter.fieldMetadataId,
        fieldName,
      });

      if (!isNonEmptyString(relationTargetFieldName)) {
        return { ...recordFilter, fieldMetadataId };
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
        ...recordFilter,
        fieldMetadataId,
        relationTargetFieldMetadataId: metadata.fieldIdOrThrow({
          name: relationTargetFieldName,
          objectMetadataId: relationTargetObjectMetadataId,
          argumentName: 'relationTargetFieldName',
        }),
      };
    },
  );

  const recordSorts = input.orderBy?.recordSorts?.map(
    ({ fieldName, ...recordSort }) => ({
      ...recordSort,
      fieldMetadataId: resolveFieldIdOrThrow({
        fieldMetadataId: recordSort.fieldMetadataId,
        fieldName,
      }),
    }),
  );

  return {
    ...step,
    settings: {
      ...step.settings,
      input: {
        ...input,
        filter: isDefined(input.filter)
          ? { ...input.filter, recordFilters }
          : undefined,
        orderBy: isDefined(input.orderBy)
          ? { ...input.orderBy, recordSorts }
          : undefined,
      },
    },
  };
};
