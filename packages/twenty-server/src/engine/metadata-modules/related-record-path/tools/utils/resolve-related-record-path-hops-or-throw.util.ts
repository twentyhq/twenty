/* @license Enterprise */

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { resolveFieldMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-field-metadata-reference-or-throw.util';
import { resolveObjectMetadataReferenceOrThrow } from 'src/engine/core-modules/tool-provider/utils/resolve-object-metadata-reference-or-throw.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

type RelatedRecordPathHopsInput = {
  objectName?: string;
  objectMetadataId?: string;
  firstFieldName?: string;
  firstFieldMetadataId?: string;
  secondFieldName?: string | null;
  secondFieldMetadataId?: string | null;
  thirdFieldName?: string | null;
  thirdFieldMetadataId?: string | null;
};

export const resolveRelatedRecordPathHopsOrThrow = ({
  input,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  input: RelatedRecordPathHopsInput;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}) => {
  const objectMetadataId = resolveObjectMetadataReferenceOrThrow({
    objectMetadataId: input.objectMetadataId,
    objectName: input.objectName,
    flatObjectMetadataMaps,
  });

  const resolveHop = ({
    fieldMetadataId,
    fieldName,
    fromObjectMetadataId,
    argumentName,
  }: {
    fieldMetadataId?: string | null;
    fieldName?: string | null;
    fromObjectMetadataId: string;
    argumentName: string;
  }) => {
    const resolvedFieldMetadataId = resolveFieldMetadataReferenceOrThrow({
      fieldMetadataId,
      fieldName,
      objectMetadataId: fromObjectMetadataId,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      argumentName,
    });

    const nextObjectMetadataId =
      findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: resolvedFieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      })?.relationTargetObjectMetadataId ?? fromObjectMetadataId;

    return { resolvedFieldMetadataId, nextObjectMetadataId };
  };

  const isHopSet = ({
    fieldMetadataId,
    fieldName,
  }: {
    fieldMetadataId?: string | null;
    fieldName?: string | null;
  }) => isDefined(fieldMetadataId) || isNonEmptyString(fieldName);

  const firstHop = resolveHop({
    fieldMetadataId: input.firstFieldMetadataId,
    fieldName: input.firstFieldName,
    fromObjectMetadataId: objectMetadataId,
    argumentName: 'firstFieldName',
  });

  const secondHop = isHopSet({
    fieldMetadataId: input.secondFieldMetadataId,
    fieldName: input.secondFieldName,
  })
    ? resolveHop({
        fieldMetadataId: input.secondFieldMetadataId,
        fieldName: input.secondFieldName,
        fromObjectMetadataId: firstHop.nextObjectMetadataId,
        argumentName: 'secondFieldName',
      })
    : undefined;

  const thirdHop = isHopSet({
    fieldMetadataId: input.thirdFieldMetadataId,
    fieldName: input.thirdFieldName,
  })
    ? resolveHop({
        fieldMetadataId: input.thirdFieldMetadataId,
        fieldName: input.thirdFieldName,
        fromObjectMetadataId:
          secondHop?.nextObjectMetadataId ?? firstHop.nextObjectMetadataId,
        argumentName: 'thirdFieldName',
      })
    : undefined;

  return {
    objectMetadataId,
    firstFieldMetadataId: firstHop.resolvedFieldMetadataId,
    secondFieldMetadataId:
      secondHop?.resolvedFieldMetadataId ?? input.secondFieldMetadataId,
    thirdFieldMetadataId:
      thirdHop?.resolvedFieldMetadataId ?? input.thirdFieldMetadataId,
  };
};
