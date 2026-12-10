import { isDefined } from 'twenty-shared/utils';

import {
  FlatEntityMapsException,
  FlatEntityMapsExceptionCode,
} from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { type FromEntityToFlatEntityArgs } from 'src/engine/workspace-cache/types/from-entity-to-flat-entity-args.type';

export const transformPageLayoutFilterBindingEntityToFlatPageLayoutFilterBinding =
  ({
    entity: binding,
    applicationIdToUniversalIdentifierMap,
    pageLayoutFilterIdToUniversalIdentifierMap,
    pageLayoutWidgetIdToUniversalIdentifierMap,
    fieldMetadataIdToUniversalIdentifierMap,
  }: FromEntityToFlatEntityArgs<'pageLayoutFilterBinding'>): FlatPageLayoutFilterBinding => {
    const applicationUniversalIdentifier =
      applicationIdToUniversalIdentifierMap.get(binding.applicationId);
    const pageLayoutFilterUniversalIdentifier =
      pageLayoutFilterIdToUniversalIdentifierMap.get(
        binding.pageLayoutFilterId,
      );
    const pageLayoutWidgetUniversalIdentifier =
      pageLayoutWidgetIdToUniversalIdentifierMap.get(
        binding.pageLayoutWidgetId,
      );
    const fieldMetadataUniversalIdentifier =
      fieldMetadataIdToUniversalIdentifierMap.get(binding.fieldMetadataId);
    const relationTargetFieldMetadataUniversalIdentifier = isDefined(
      binding.relationTargetFieldMetadataId,
    )
      ? fieldMetadataIdToUniversalIdentifierMap.get(
          binding.relationTargetFieldMetadataId,
        )
      : null;

    if (
      !isDefined(applicationUniversalIdentifier) ||
      !isDefined(pageLayoutFilterUniversalIdentifier) ||
      !isDefined(pageLayoutWidgetUniversalIdentifier) ||
      !isDefined(fieldMetadataUniversalIdentifier) ||
      (isDefined(binding.relationTargetFieldMetadataId) &&
        !isDefined(relationTargetFieldMetadataUniversalIdentifier))
    ) {
      throw new FlatEntityMapsException(
        `Missing relation for page layout filter binding ${binding.id}`,
        FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
      );
    }

    return {
      id: binding.id,
      workspaceId: binding.workspaceId,
      applicationId: binding.applicationId,
      universalIdentifier: binding.universalIdentifier,
      pageLayoutFilterId: binding.pageLayoutFilterId,
      pageLayoutWidgetId: binding.pageLayoutWidgetId,
      fieldMetadataId: binding.fieldMetadataId,
      relationTargetFieldMetadataId:
        binding.relationTargetFieldMetadataId ?? null,
      subFieldName: binding.subFieldName ?? null,
      isActive: binding.isActive,
      overrides: binding.overrides,
      createdAt: binding.createdAt.toISOString(),
      updatedAt: binding.updatedAt.toISOString(),
      deletedAt: binding.deletedAt?.toISOString() ?? null,
      applicationUniversalIdentifier,
      pageLayoutFilterUniversalIdentifier,
      pageLayoutWidgetUniversalIdentifier,
      fieldMetadataUniversalIdentifier,
      relationTargetFieldMetadataUniversalIdentifier:
        relationTargetFieldMetadataUniversalIdentifier ?? null,
    };
  };
