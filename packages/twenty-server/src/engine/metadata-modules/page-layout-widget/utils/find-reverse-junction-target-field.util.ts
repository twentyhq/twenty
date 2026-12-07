import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatFieldMetadataMaps } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-maps.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { findActiveFlatFieldMetadataById } from 'src/engine/metadata-modules/page-layout-widget/utils/find-active-flat-field-metadata-by-id.util';

export const findReverseJunctionTargetField = ({
  ownerFieldId,
  inverseFieldId,
  flatFieldMetadataMaps,
}: {
  ownerFieldId: string | null;
  inverseFieldId: string;
  flatFieldMetadataMaps: FlatFieldMetadataMaps;
}) => {
  const findField = (id?: string | null) =>
    findActiveFlatFieldMetadataById(id, flatFieldMetadataMaps);
  const owner = findField(ownerFieldId);
  if (
    !isDefined(owner) ||
    !isFlatFieldMetadataOfType(owner, FieldMetadataType.RELATION) ||
    !isDefined(owner.settings.junctionTargetFieldId)
  ) {
    return null;
  }

  if (owner.settings.junctionTargetFieldId !== inverseFieldId) {
    const inverse = findField(inverseFieldId);
    if (
      !isDefined(inverse?.morphId) ||
      findField(owner.settings.junctionTargetFieldId)?.morphId !==
        inverse.morphId
    ) {
      return null;
    }
  }
  return findField(owner.relationTargetFieldMetadataId);
};
