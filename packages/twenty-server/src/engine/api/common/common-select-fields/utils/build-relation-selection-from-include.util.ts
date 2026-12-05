import { isDefined } from 'twenty-shared/utils';

import { CommonSelectFieldsException } from 'src/engine/api/common/common-select-fields/common-select-fields.exception';
import { type RelationIncludeTree } from 'src/engine/api/common/common-select-fields/types/relation-include-tree.type';
import { buildFieldSelection } from 'src/engine/api/common/common-select-fields/utils/build-field-selection.util';
import { getReadableRelationTargetFlatObjectMetadata } from 'src/engine/api/common/common-select-fields/utils/get-readable-relation-target-flat-object-metadata.util';
import { type CommonSelectedFields } from 'src/engine/api/common/types/common-selected-fields-result.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findManyFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export const buildRelationSelectionFromInclude = ({
  includeTree,
  flatObjectMetadata,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
  unreadableFieldMetadataIds,
  readableObjectMetadataIds,
}: {
  includeTree: RelationIncludeTree;
  flatObjectMetadata: FlatObjectMetadata;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
  unreadableFieldMetadataIds: ReadonlySet<string>;
  readableObjectMetadataIds: ReadonlySet<string>;
}): CommonSelectedFields['relations'] => {
  const flatFields = findManyFlatEntityByIdInFlatEntityMapsOrThrow({
    flatEntityIds: flatObjectMetadata.fieldIds,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  return Object.fromEntries(
    Object.entries(includeTree).map(
      ([relationFieldName, nestedIncludeTree]) => {
        const flatField = flatFields.find(
          (field) => field.name === relationFieldName,
        );

        const relationTargetObjectMetadata = isDefined(flatField)
          ? getReadableRelationTargetFlatObjectMetadata({
              flatField,
              flatObjectMetadataMaps,
              unreadableFieldMetadataIds,
              readableObjectMetadataIds,
            })
          : undefined;

        // Unknown and unreadable relations share one error so the response does
        // not reveal fields hidden by permissions
        if (!isDefined(relationTargetObjectMetadata)) {
          throw new CommonSelectFieldsException(
            `'${relationFieldName}' is not a readable relation of '${flatObjectMetadata.nameSingular}'`,
          );
        }

        return [
          relationFieldName,
          {
            fieldName: relationFieldName,
            selectedFields: {
              fields: buildFieldSelection({
                unreadableFieldMetadataIds,
                flatObjectMetadata: relationTargetObjectMetadata,
                flatFields: findManyFlatEntityByIdInFlatEntityMapsOrThrow({
                  flatEntityIds: relationTargetObjectMetadata.fieldIds,
                  flatEntityMaps: flatFieldMetadataMaps,
                }),
              }),
              aggregates: [],
              relations: buildRelationSelectionFromInclude({
                includeTree: nestedIncludeTree,
                flatObjectMetadata: relationTargetObjectMetadata,
                flatObjectMetadataMaps,
                flatFieldMetadataMaps,
                unreadableFieldMetadataIds,
                readableObjectMetadataIds,
              }),
            },
          },
        ];
      },
    ),
  );
};
