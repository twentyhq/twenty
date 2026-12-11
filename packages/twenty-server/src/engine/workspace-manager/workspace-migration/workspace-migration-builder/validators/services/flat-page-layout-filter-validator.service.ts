import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS } from 'src/engine/metadata-modules/flat-page-layout-filter/constants/page-layout-types-supporting-filters.constant';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { validatePageLayoutFilterSourcesAndDefaultValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-sources-and-default-value.util';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { PageLayoutExceptionCode } from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';

@Injectable()
export class FlatPageLayoutFilterValidatorService {
  public validateFlatPageLayoutFilterCreation({
    flatEntityToValidate: flatPageLayoutFilter,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatPageLayoutMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatObjectMetadataMaps,
    },
  }: Pick<
    UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.pageLayoutFilter
    >,
    'flatEntityToValidate' | 'optimisticFlatEntityMapsAndRelatedFlatEntityMaps'
  >): FailedFlatEntityValidation<'pageLayoutFilter', 'create'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatPageLayoutFilter.universalIdentifier,
        label: flatPageLayoutFilter.label,
      },
      metadataName: 'pageLayoutFilter',
      type: 'create',
    });

    const referencedPageLayout = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatPageLayoutFilter.pageLayoutUniversalIdentifier,
      flatEntityMaps: flatPageLayoutMaps,
    });

    if (!isDefined(referencedPageLayout)) {
      validationResult.errors.push({
        code: PageLayoutExceptionCode.PAGE_LAYOUT_NOT_FOUND,
        message: t`Page layout not found`,
        userFriendlyMessage: msg`Page layout not found`,
      });
    } else if (
      !PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS.includes(referencedPageLayout.type)
    ) {
      const pageLayoutType = referencedPageLayout.type;

      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Page layout filters are not supported on ${pageLayoutType} page layouts`,
        userFriendlyMessage: msg`Filters can only be added to dashboards and standalone pages`,
        value: pageLayoutType,
      });
    }

    if (!isNonEmptyString(flatPageLayoutFilter.label)) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Page layout filter label is required`,
        userFriendlyMessage: msg`Filter label is required`,
      });
    }

    validationResult.errors.push(
      ...validatePageLayoutFilterSourcesAndDefaultValue({
        flatPageLayoutFilter,
        flatEntityMaps: {
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
          flatObjectMetadataMaps,
        },
        isInactiveSourceFieldAllowed: false,
        isInactiveTargetObjectAllowed: false,
        shouldCheckDefaultValueAgainstSources: true,
      }),
    );

    return validationResult;
  }

  public validateFlatPageLayoutFilterDeletion({
    flatEntityToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatPageLayoutFilterMaps: optimisticFlatPageLayoutFilterMaps,
    },
  }: Pick<
    UniversalFlatEntityValidationArgs<
      typeof ALL_METADATA_NAME.pageLayoutFilter
    >,
    'flatEntityToValidate' | 'optimisticFlatEntityMapsAndRelatedFlatEntityMaps'
  >): FailedFlatEntityValidation<'pageLayoutFilter', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatEntityToValidate.universalIdentifier,
        label: flatEntityToValidate.label,
      },
      metadataName: 'pageLayoutFilter',
      type: 'delete',
    });

    const existingPageLayoutFilter = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatEntityToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatPageLayoutFilterMaps,
    });

    if (!isDefined(existingPageLayoutFilter)) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.PAGE_LAYOUT_FILTER_NOT_FOUND,
        message: t`Page layout filter not found`,
        userFriendlyMessage: msg`Page layout filter not found`,
      });
    }

    return validationResult;
  }

  public validateFlatPageLayoutFilterUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatPageLayoutFilterMaps: optimisticFlatPageLayoutFilterMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatObjectMetadataMaps,
    },
  }: Pick<
    FlatEntityUpdateValidationArgs<typeof ALL_METADATA_NAME.pageLayoutFilter>,
    | 'universalIdentifier'
    | 'flatEntityUpdate'
    | 'optimisticFlatEntityMapsAndRelatedFlatEntityMaps'
  >): FailedFlatEntityValidation<'pageLayoutFilter', 'update'> {
    const fromFlatPageLayoutFilter = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatPageLayoutFilterMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'pageLayoutFilter',
      type: 'update',
    });

    if (!isDefined(fromFlatPageLayoutFilter)) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.PAGE_LAYOUT_FILTER_NOT_FOUND,
        message: t`Page layout filter not found`,
        userFriendlyMessage: msg`Page layout filter not found`,
      });

      return validationResult;
    }

    if (
      isDefined(flatEntityUpdate.pageLayoutUniversalIdentifier) &&
      flatEntityUpdate.pageLayoutUniversalIdentifier !==
        fromFlatPageLayoutFilter.pageLayoutUniversalIdentifier
    ) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Page layout filter page layout cannot be changed after creation`,
        userFriendlyMessage: msg`A filter cannot be moved to another page layout`,
      });
    }

    // Bindings are validated against the filter type and target object, so changing either would orphan them.
    if (
      isDefined(flatEntityUpdate.type) &&
      flatEntityUpdate.type !== fromFlatPageLayoutFilter.type
    ) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Page layout filter type cannot be changed after creation`,
        userFriendlyMessage: msg`A filter's type cannot be changed`,
      });
    }

    if (
      isDefined(flatEntityUpdate.targetObjectMetadataUniversalIdentifier) &&
      flatEntityUpdate.targetObjectMetadataUniversalIdentifier !==
        fromFlatPageLayoutFilter.targetObjectMetadataUniversalIdentifier
    ) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Page layout filter target object cannot be changed after creation`,
        userFriendlyMessage: msg`A filter's object cannot be changed`,
      });
    }

    if (
      flatEntityUpdate.label !== undefined &&
      !isNonEmptyString(flatEntityUpdate.label)
    ) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Page layout filter label is required`,
        userFriendlyMessage: msg`Filter label is required`,
      });
    }

    const toFlatPageLayoutFilter = {
      ...fromFlatPageLayoutFilter,
      ...flatEntityUpdate,
    };
    validationResult.errors.push(
      ...validatePageLayoutFilterSourcesAndDefaultValue({
        flatPageLayoutFilter: toFlatPageLayoutFilter,
        flatEntityMaps: {
          flatFieldMetadataMaps,
          flatFieldMetadataOptionMaps,
          flatObjectMetadataMaps,
        },
        isInactiveSourceFieldAllowed:
          toFlatPageLayoutFilter.fieldMetadataUniversalIdentifier ===
          fromFlatPageLayoutFilter.fieldMetadataUniversalIdentifier,
        isInactiveTargetObjectAllowed: true,
        // A default saved earlier must not block unrelated edits once options change.
        shouldCheckDefaultValueAgainstSources:
          'defaultValue' in flatEntityUpdate ||
          'fieldMetadataUniversalIdentifier' in flatEntityUpdate,
      }),
    );

    return validationResult;
  }
}
