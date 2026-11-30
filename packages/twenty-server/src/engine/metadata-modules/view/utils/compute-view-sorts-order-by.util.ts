import { checkIfFieldIsLabelIdentifier } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, turnRecordSortsIntoOrderBy } from 'twenty-shared/utils';

import { type ObjectRecordOrderBy } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type ViewSortDTO } from 'src/engine/metadata-modules/view-sort/dtos/view-sort.dto';

const findObjectFields = ({
  flatObjectMetadata,
  flatFieldMetadataMaps,
}: {
  flatObjectMetadata: Pick<FlatObjectMetadata, 'fieldIds'>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}) =>
  findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatObjectMetadata.fieldIds,
    flatEntityMaps: flatFieldMetadataMaps,
  });

export const computeViewSortsOrderBy = ({
  viewSorts,
  flatObjectMetadata,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  viewSorts: Pick<
    ViewSortDTO,
    | 'fieldMetadataId'
    | 'direction'
    | 'subFieldName'
    | 'relationTargetFieldMetadataId'
  >[];
  flatObjectMetadata: Pick<FlatObjectMetadata, 'fieldIds' | 'isRemote'>;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): ObjectRecordOrderBy =>
  turnRecordSortsIntoOrderBy({
    recordSorts: viewSorts,
    findFieldById: (fieldMetadataId) =>
      findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      }),
    findRelationLabelIdentifierField: (relationField) => {
      const relatedFlatObjectMetadata = isDefined(
        relationField.relationTargetObjectMetadataId,
      )
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: relationField.relationTargetObjectMetadataId,
            flatEntityMaps: flatObjectMetadataMaps,
          })
        : undefined;

      return isDefined(relatedFlatObjectMetadata)
        ? findObjectFields({
            flatObjectMetadata: relatedFlatObjectMetadata,
            flatFieldMetadataMaps,
          }).find((field) =>
            checkIfFieldIsLabelIdentifier(field, relatedFlatObjectMetadata),
          )
        : undefined;
    },
    shouldOrderByPosition:
      !flatObjectMetadata.isRemote &&
      findObjectFields({ flatObjectMetadata, flatFieldMetadataMaps }).some(
        (field) => field.type === FieldMetadataType.POSITION,
      ),
  }) as ObjectRecordOrderBy;
