import { FieldMetadataType } from '@/types';
import { isDefined } from '@/utils/validation/isDefined';
import { findFieldMetadataItemByFieldMetadataId } from './findFieldMetadataItemByFieldMetadataId';
import { type JunctionObject, type JunctionConfig } from './JunctionMetadata';
import { hasJunctionTargetFieldId } from './hasJunctionTargetFieldId';
import { isValidJunctionTargetField } from './isValidJunctionTargetField';

type GetJunctionConfigArgs<TObject extends JunctionObject> = {
  settings: unknown;
  relationObjectMetadataId: string;
  relationTargetFieldMetadataId?: string;
  sourceObjectMetadataId?: string;
  findObject: (id: string) => TObject | undefined;
};

export const getJunctionConfig = <TObject extends JunctionObject>({
  settings,
  relationObjectMetadataId,
  relationTargetFieldMetadataId,
  sourceObjectMetadataId,
  findObject,
}: GetJunctionConfigArgs<TObject>): JunctionConfig<TObject> | null => {
  const junctionObjectMetadata = findObject(relationObjectMetadataId);

  if (!isDefined(junctionObjectMetadata)) {
    return null;
  }

  const findSourceField = (
    excludeFieldId?: string,
  ): TObject['fields'][number] | undefined => {
    if (!isDefined(sourceObjectMetadataId)) {
      return undefined;
    }

    const relationField = junctionObjectMetadata.fields.find(
      (field) =>
        field.type === FieldMetadataType.RELATION &&
        field.relation?.targetObjectMetadata.id === sourceObjectMetadataId &&
        field.id !== excludeFieldId,
    );

    if (isDefined(relationField)) {
      return relationField;
    }

    return junctionObjectMetadata.fields.find(
      (field) =>
        field.type === FieldMetadataType.MORPH_RELATION &&
        field.id !== excludeFieldId &&
        field.morphRelations?.some(
          (morphRelation) =>
            morphRelation.targetObjectMetadata.id === sourceObjectMetadataId,
        ),
    );
  };

  const hasConfiguredTargetField = hasJunctionTargetFieldId(settings);
  const configuredTargetField = hasConfiguredTargetField
    ? findFieldMetadataItemByFieldMetadataId({
        fieldMetadataItems: junctionObjectMetadata.fields,
        fieldMetadataId: settings.junctionTargetFieldId,
      })
    : undefined;
  const relationSourceField = isDefined(relationTargetFieldMetadataId)
    ? findFieldMetadataItemByFieldMetadataId({
        fieldMetadataItems: junctionObjectMetadata.fields,
        fieldMetadataId: relationTargetFieldMetadataId,
      })
    : undefined;
  const sourceField =
    relationSourceField ?? findSourceField(configuredTargetField?.id);
  const invalidConfiguredJunction: JunctionConfig<TObject> = {
    junctionObjectMetadata,
    targetFields: [],
    isMorphRelation: false,
    isValid: false,
  };

  // Legacy workspaces can lack the target marker; only infer a pure junction (unlabeled, one morph target).
  const inferredMorphTargetFields = hasConfiguredTargetField
    ? []
    : junctionObjectMetadata.fields.filter(
        (field) => field.type === FieldMetadataType.MORPH_RELATION,
      );
  const labelIdentifierField = junctionObjectMetadata.fields.find(
    (field) =>
      field.id === junctionObjectMetadata.labelIdentifierFieldMetadataId,
  );
  const targetField =
    configuredTargetField ??
    (sourceField?.type === FieldMetadataType.RELATION &&
    labelIdentifierField?.type === FieldMetadataType.UUID &&
    inferredMorphTargetFields.length === 1
      ? inferredMorphTargetFields[0]
      : undefined);

  if (!isDefined(targetField)) {
    return hasConfiguredTargetField ? invalidConfiguredJunction : null;
  }

  if (
    !isValidJunctionTargetField({
      fieldMetadataItem: targetField,
      sourceFieldMetadataId: relationTargetFieldMetadataId,
    })
  ) {
    return hasConfiguredTargetField ? invalidConfiguredJunction : null;
  }

  const isMorphRelation = targetField.type === FieldMetadataType.MORPH_RELATION;

  return {
    junctionObjectMetadata,
    targetFields: [targetField],
    sourceField,
    isMorphRelation,
    isValid: true,
  };
};
