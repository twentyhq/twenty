import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { findFlatFieldMetadataByName } from 'src/engine/metadata-modules/flat-field-metadata/utils/find-flat-field-metadata-by-name.util';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { formatFieldNameCandidates } from 'src/engine/metadata-modules/page-layout/tools/utils/format-field-name-candidates.util';
import { getEffectiveFlatFieldsOfObject } from 'src/engine/metadata-modules/page-layout/tools/utils/get-effective-flat-fields-of-object.util';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';

export const resolveWidgetViewFieldByNameOrThrow = ({
  fieldName,
  flatObjectMetadata,
  flatFieldMetadataMaps,
  candidateFieldNames,
}: {
  fieldName: string;
  flatObjectMetadata: FlatObjectMetadata;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  candidateFieldNames?: string[];
}): FlatFieldMetadata => {
  const storedFlatFieldMetadata = findFlatFieldMetadataByName({
    fieldName,
    flatObjectMetadata,
    flatFieldMetadataMaps,
  });

  if (!isDefined(storedFlatFieldMetadata)) {
    const fieldNames =
      candidateFieldNames ??
      getEffectiveFlatFieldsOfObject({
        flatObjectMetadata,
        flatFieldMetadataMaps,
      })
        .filter((flatFieldMetadata) => flatFieldMetadata.isActive)
        .map((flatFieldMetadata) => flatFieldMetadata.name);

    throw new ViewException(
      `Field "${fieldName}" not found on ${flatObjectMetadata.nameSingular}. Field names refer to the widget's view object (${flatObjectMetadata.nameSingular}), not the record page's object. Candidates: ${formatFieldNameCandidates(fieldNames)}.`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  const flatFieldMetadata = resolveEffectiveFlatEntity({
    metadataName: 'fieldMetadata',
    flatEntity: storedFlatFieldMetadata,
  });

  if (!flatFieldMetadata.isActive) {
    throw new ViewException(
      `Field "${fieldName}" is inactive on ${flatObjectMetadata.nameSingular}.`,
      ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  return flatFieldMetadata;
};
