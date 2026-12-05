import {
  FieldMetadataType,
  type OrderBy,
  type RecordGqlOperationOrderBy,
  ViewSortDirection,
} from 'twenty-shared/types';
import {
  getOrderByForFieldMetadataType,
  getOrderByForRelationField,
  isDefined,
} from 'twenty-shared/utils';

import { type ObjectRecordOrderBy } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { DEFAULT_LABEL_IDENTIFIER_FIELD_NAME } from 'src/engine/metadata-modules/object-metadata/constants/object-metadata.constants';

export type RecordSortToCompute = {
  fieldMetadataId: string;
  direction: `${ViewSortDirection}`;
  subFieldName?: string | null;
  relationTargetFieldMetadataId?: string | null;
};

const POSITION_TIEBREAKER_ORDER_BY = [
  { position: 'AscNullsFirst' },
] satisfies RecordGqlOperationOrderBy;

const findLabelIdentifierFlatFieldMetadata = ({
  relationFlatFieldMetadata: { relationTargetObjectMetadataId },
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  relationFlatFieldMetadata: Pick<
    OrmFlatFieldMetadata,
    'relationTargetObjectMetadataId'
  >;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): OrmFlatFieldMetadata | undefined => {
  const targetFlatObjectMetadata = isDefined(relationTargetObjectMetadataId)
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: relationTargetObjectMetadataId,
        flatEntityMaps: flatObjectMetadataMaps,
      })
    : undefined;

  if (!isDefined(targetFlatObjectMetadata)) {
    return undefined;
  }

  return findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: targetFlatObjectMetadata.fieldIds,
    flatEntityMaps: flatFieldMetadataMaps,
  }).find((flatFieldMetadata) =>
    isDefined(targetFlatObjectMetadata.labelIdentifierFieldMetadataId)
      ? flatFieldMetadata.id ===
        targetFlatObjectMetadata.labelIdentifierFieldMetadataId
      : flatFieldMetadata.name === DEFAULT_LABEL_IDENTIFIER_FIELD_NAME,
  );
};

const computeRecordSortOrderBy = ({
  recordSort,
  flatObjectMetadata,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  recordSort: RecordSortToCompute;
  flatObjectMetadata: FlatObjectMetadata;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): RecordGqlOperationOrderBy => {
  const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: recordSort.fieldMetadataId,
    flatEntityMaps: flatFieldMetadataMaps,
  });

  if (
    !isDefined(flatFieldMetadata) ||
    flatFieldMetadata.objectMetadataId !== flatObjectMetadata.id
  ) {
    throw new Error(
      `Sort references field ${recordSort.fieldMetadataId}, which does not exist on ${flatObjectMetadata.nameSingular}`,
    );
  }

  const orderByDirection: OrderBy =
    recordSort.direction === ViewSortDirection.DESC
      ? 'DescNullsLast'
      : 'AscNullsLast';

  if (flatFieldMetadata.type !== FieldMetadataType.RELATION) {
    return getOrderByForFieldMetadataType({
      field: flatFieldMetadata,
      orderByDirection,
      primaryCompositeSubField: recordSort.subFieldName,
    });
  }

  const relationTargetFlatFieldMetadata = isDefined(
    recordSort.relationTargetFieldMetadataId,
  )
    ? findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: recordSort.relationTargetFieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      })
    : undefined;

  // A sort on a field of the related record, or else on its label identifier
  if (isDefined(relationTargetFlatFieldMetadata)) {
    return getOrderByForFieldMetadataType({
      field: relationTargetFlatFieldMetadata,
      orderByDirection,
      primaryCompositeSubField: recordSort.subFieldName,
    }).map((relationTargetOrderBy) => ({
      [flatFieldMetadata.name]: relationTargetOrderBy,
    }));
  }

  return getOrderByForRelationField({
    field: flatFieldMetadata,
    labelIdentifierField: findLabelIdentifierFlatFieldMetadata({
      relationFlatFieldMetadata: flatFieldMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }),
    orderByDirection,
  });
};

// Same order as the record table computes for these sorts, unsorted records included
export const computeRecordGqlOperationOrderByFromFlatMaps = ({
  recordSorts,
  flatObjectMetadata,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  recordSorts: RecordSortToCompute[];
  flatObjectMetadata: FlatObjectMetadata;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): ObjectRecordOrderBy | undefined => {
  const sortsOrderBy = recordSorts.flatMap((recordSort) =>
    computeRecordSortOrderBy({
      recordSort,
      flatObjectMetadata,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }),
  );

  const hasPositionField = findManyFlatEntityByIdInFlatEntityMaps({
    flatEntityIds: flatObjectMetadata.fieldIds,
    flatEntityMaps: flatFieldMetadataMaps,
  }).some(
    (flatFieldMetadata) =>
      flatFieldMetadata.type === FieldMetadataType.POSITION,
  );

  const orderBy =
    !flatObjectMetadata.isRemote && hasPositionField
      ? [...sortsOrderBy, ...POSITION_TIEBREAKER_ORDER_BY]
      : sortsOrderBy;

  return orderBy.length > 0 ? (orderBy as ObjectRecordOrderBy) : undefined;
};
