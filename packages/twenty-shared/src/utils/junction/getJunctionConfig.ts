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

  const findLegacyMorphTargetField = () => {
    if (sourceField?.type !== FieldMetadataType.RELATION) {
      return undefined;
    }

    // Older workspaces can lack the target marker on an unlabeled junction.
    const labelIdentifierField = junctionObjectMetadata.fields.find(
      (field) =>
        field.id === junctionObjectMetadata.labelIdentifierFieldMetadataId,
    );
    if (labelIdentifierField?.type !== FieldMetadataType.UUID) {
      return undefined;
    }

    const morphFields = junctionObjectMetadata.fields.filter(
      (field) => field.type === FieldMetadataType.MORPH_RELATION,
    );

    return morphFields.length === 1 ? morphFields[0] : undefined;
  };
  const targetField = hasConfiguredTargetField
    ? configuredTargetField
    : findLegacyMorphTargetField();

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
