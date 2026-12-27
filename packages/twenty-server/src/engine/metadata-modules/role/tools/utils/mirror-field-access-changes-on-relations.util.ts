import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type SaveRoleFieldInput } from 'src/engine/metadata-modules/role/tools/schemas/save-role-input.schema';
import { type RoleInputProblems } from 'src/engine/metadata-modules/role/tools/utils/create-role-input-problems.util';

export type FieldAccessChange = SaveRoleFieldInput & {
  path: string;
  flatFieldMetadata: FlatFieldMetadata;
  objectUniversalIdentifier: string;
};

const findInverseField = ({
  flatFieldMetadata: {
    type,
    relationTargetFieldMetadataUniversalIdentifier: inverseFieldIdentifier,
  },
  flatFieldMetadataMaps,
}: {
  flatFieldMetadata: FlatFieldMetadata;
  flatFieldMetadataMaps: AllFlatEntityMaps['flatFieldMetadataMaps'];
}): FlatFieldMetadata | undefined => {
  if (
    type !== FieldMetadataType.RELATION ||
    !isDefined(inverseFieldIdentifier)
  ) {
    return undefined;
  }

  return flatFieldMetadataMaps.byUniversalIdentifier[inverseFieldIdentifier];
};

// Both sides of a relation show the same link, so they get the same access
export const mirrorFieldAccessChangesOnRelations = ({
  fieldAccessChanges,
  flatFieldMetadataMaps,
  problems,
}: {
  fieldAccessChanges: FieldAccessChange[];
  flatFieldMetadataMaps: AllFlatEntityMaps['flatFieldMetadataMaps'];
  problems: RoleInputProblems;
}): FieldAccessChange[] => {
  const changeByFieldIdentifier = new Map(
    fieldAccessChanges.map((change) => [
      change.flatFieldMetadata.universalIdentifier,
      change,
    ]),
  );

  for (const change of fieldAccessChanges) {
    const { flatFieldMetadata, access, path } = change;
    const inverseField = findInverseField({
      flatFieldMetadata,
      flatFieldMetadataMaps,
    });

    if (!isDefined(inverseField)) {
      continue;
    }

    const inverseChange = changeByFieldIdentifier.get(
      inverseField.universalIdentifier,
    );

    if (isDefined(inverseChange) && inverseChange.access !== access) {
      problems.report({
        path,
        problem: `"${change.fieldName}" and ${inverseChange.path} "${inverseChange.fieldName}" are two sides of one relation, so give them the same access.`,
      });
    }

    changeByFieldIdentifier.set(inverseField.universalIdentifier, {
      ...change,
      flatFieldMetadata: inverseField,
      objectUniversalIdentifier: inverseField.objectMetadataUniversalIdentifier,
    });
  }

  return [...changeByFieldIdentifier.values()];
};
