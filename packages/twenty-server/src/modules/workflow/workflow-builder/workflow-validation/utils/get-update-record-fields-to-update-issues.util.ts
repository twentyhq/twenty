import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { type ObjectMetadataInfo } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';

// Update Record writes a many-to-one relation through its join column, so a relation name matches nothing
export const getUpdateRecordFieldsToUpdateIssues = ({
  fieldsToUpdate,
  objectMetadataInfo,
  stepLabel,
  stepId,
}: {
  fieldsToUpdate: string[];
  objectMetadataInfo: Pick<
    ObjectMetadataInfo,
    'flatObjectMetadata' | 'flatFieldMetadataMaps'
  >;
  stepLabel: string;
  stepId?: string;
}): WorkflowValidationIssue[] => {
  const manyToOneRelationFieldNames = new Set(
    getFlatFieldsFromFlatObjectMetadata(
      objectMetadataInfo.flatObjectMetadata,
      objectMetadataInfo.flatFieldMetadataMaps,
    )
      .filter(
        (flatFieldMetadata) =>
          isFlatFieldMetadataOfType(
            flatFieldMetadata,
            FieldMetadataType.RELATION,
          ) &&
          flatFieldMetadata.settings.relationType === RelationType.MANY_TO_ONE,
      )
      .map(({ name }) => name),
  );

  return fieldsToUpdate
    .filter((fieldName) => manyToOneRelationFieldNames.has(fieldName))
    .map((fieldName) => {
      const joinColumnName = computeMorphOrRelationFieldJoinColumnName({
        name: fieldName,
      });

      return {
        severity: 'error',
        code: 'UPDATE_RECORD_RELATION_IN_FIELDS_TO_UPDATE',
        message: `Step "${stepLabel}" lists the relation "${fieldName}" in fieldsToUpdate: list its join column "${joinColumnName}" instead, with the related record id as its value in objectRecord.`,
        stepId,
      };
    });
};
