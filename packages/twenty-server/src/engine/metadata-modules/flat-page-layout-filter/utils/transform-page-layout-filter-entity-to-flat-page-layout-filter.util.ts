import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { type FromEntityToFlatEntityArgs } from 'src/engine/workspace-cache/types/from-entity-to-flat-entity-args.type';

export const transformPageLayoutFilterEntityToFlatPageLayoutFilter = ({
  entity: pageLayoutFilterEntity,
  applicationIdToUniversalIdentifierMap,
  pageLayoutIdToUniversalIdentifierMap,
  fieldMetadataIdToUniversalIdentifierMap,
  objectMetadataIdToUniversalIdentifierMap,
}: FromEntityToFlatEntityArgs<'pageLayoutFilter'>): FlatPageLayoutFilter => {
  const applicationUniversalIdentifier =
    applicationIdToUniversalIdentifierMap.get(
      pageLayoutFilterEntity.applicationId,
    );

  if (!isDefined(applicationUniversalIdentifier)) {
    throw new FlatEntityMapsException(
      `Application with id ${pageLayoutFilterEntity.applicationId} not found for pageLayoutFilter ${pageLayoutFilterEntity.id}`,
      FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
    );
  }

  const pageLayoutUniversalIdentifier =
    pageLayoutIdToUniversalIdentifierMap.get(
      pageLayoutFilterEntity.pageLayoutId,
    );

  if (!isDefined(pageLayoutUniversalIdentifier)) {
    throw new FlatEntityMapsException(
      `PageLayout with id ${pageLayoutFilterEntity.pageLayoutId} not found for pageLayoutFilter ${pageLayoutFilterEntity.id}`,
      FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
    );
  }

  const fieldMetadataUniversalIdentifier = isDefined(
    pageLayoutFilterEntity.fieldMetadataId,
  )
    ? fieldMetadataIdToUniversalIdentifierMap.get(
        pageLayoutFilterEntity.fieldMetadataId,
      )
    : null;

  if (
    isDefined(pageLayoutFilterEntity.fieldMetadataId) &&
    !isDefined(fieldMetadataUniversalIdentifier)
  ) {
    throw new FlatEntityMapsException(
      `FieldMetadata with id ${pageLayoutFilterEntity.fieldMetadataId} not found for pageLayoutFilter ${pageLayoutFilterEntity.id}`,
      FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
    );
  }

  const targetObjectMetadataUniversalIdentifier = isDefined(
    pageLayoutFilterEntity.targetObjectMetadataId,
  )
    ? objectMetadataIdToUniversalIdentifierMap.get(
        pageLayoutFilterEntity.targetObjectMetadataId,
      )
    : null;

  if (
    isDefined(pageLayoutFilterEntity.targetObjectMetadataId) &&
    !isDefined(targetObjectMetadataUniversalIdentifier)
  ) {
    throw new FlatEntityMapsException(
      `ObjectMetadata with id ${pageLayoutFilterEntity.targetObjectMetadataId} not found for pageLayoutFilter ${pageLayoutFilterEntity.id}`,
      FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
    );
  }

  return {
    createdAt: pageLayoutFilterEntity.createdAt.toISOString(),
    deletedAt: pageLayoutFilterEntity.deletedAt?.toISOString() ?? null,
    updatedAt: pageLayoutFilterEntity.updatedAt.toISOString(),
    id: pageLayoutFilterEntity.id,
    label: pageLayoutFilterEntity.label,
    icon: pageLayoutFilterEntity.icon,
    position: pageLayoutFilterEntity.position,
    type: pageLayoutFilterEntity.type,
    defaultValue: pageLayoutFilterEntity.defaultValue,
    isActive: pageLayoutFilterEntity.isActive,
    pageLayoutId: pageLayoutFilterEntity.pageLayoutId,
    fieldMetadataId: pageLayoutFilterEntity.fieldMetadataId,
    targetObjectMetadataId: pageLayoutFilterEntity.targetObjectMetadataId,
    workspaceId: pageLayoutFilterEntity.workspaceId,
    universalIdentifier: pageLayoutFilterEntity.universalIdentifier,
    applicationId: pageLayoutFilterEntity.applicationId,
    applicationUniversalIdentifier,
    pageLayoutUniversalIdentifier,
    fieldMetadataUniversalIdentifier: fieldMetadataUniversalIdentifier ?? null,
    targetObjectMetadataUniversalIdentifier:
      targetObjectMetadataUniversalIdentifier ?? null,
    overrides: pageLayoutFilterEntity.overrides ?? null,
  };
};
