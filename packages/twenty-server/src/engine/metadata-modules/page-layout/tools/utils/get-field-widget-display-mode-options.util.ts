import { isNonEmptyString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { getFieldWidgetAvailableDisplayModes } from 'src/engine/metadata-modules/page-layout/tools/utils/get-field-widget-available-display-modes.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';

export const getFieldWidgetDisplayModeOptions = ({
  fieldMetadataId,
  flatFieldMetadataMaps,
}: {
  fieldMetadataId: string;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}):
  | {
      flatFieldMetadata: FlatFieldMetadata;
      availableDisplayModes: FieldDisplayMode[];
    }
  | undefined => {
  const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: fieldMetadataId,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (!isDefined(flatFieldMetadata)) {
    return undefined;
  }

  const relationSettings = isFlatFieldMetadataOfType(
    flatFieldMetadata,
    FieldMetadataType.RELATION,
  )
    ? flatFieldMetadata.settings
    : undefined;

  const junctionTargetFieldId = relationSettings?.junctionTargetFieldId;

  const isMorphJunction =
    isNonEmptyString(junctionTargetFieldId) &&
    findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: junctionTargetFieldId,
      flatEntityMaps: flatFieldMetadataMaps,
    })?.type === FieldMetadataType.MORPH_RELATION;

  const availableDisplayModes = getFieldWidgetAvailableDisplayModes({
    fieldType: flatFieldMetadata.type,
    relationType: relationSettings?.relationType,
  });

  return {
    flatFieldMetadata,
    availableDisplayModes: isMorphJunction
      ? availableDisplayModes.filter(
          (displayMode) => displayMode !== FieldDisplayMode.TABLE,
        )
      : availableDisplayModes,
  };
};
