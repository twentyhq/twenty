import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { isFieldMetadataTypeSupportedByRecordFilter } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-field-metadata-type-supported-by-record-filter.util';
import { validatePageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-default-value.util';
import { PageLayoutFilterExceptionCode } from 'src/engine/metadata-modules/page-layout-filter/exceptions/page-layout-filter.exception';
import { PageLayoutExceptionCode } from 'src/engine/metadata-modules/page-layout/exceptions/page-layout.exception';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';

const PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS: PageLayoutType[] = [
  PageLayoutType.DASHBOARD,
  PageLayoutType.STANDALONE_PAGE,
];

@Injectable()
export class FlatPageLayoutFilterValidatorService {
  public validateFlatPageLayoutFilterCreation({
    flatEntityToValidate: flatPageLayoutFilter,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatPageLayoutMaps,
      flatFieldMetadataMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.pageLayoutFilter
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

    const referencedFieldMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatPageLayoutFilter.fieldMetadataUniversalIdentifier,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (!isDefined(referencedFieldMetadata)) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Field metadata not found`,
        userFriendlyMessage: msg`Field metadata not found`,
      });

      return validationResult;
    }

    if (
      !isFieldMetadataTypeSupportedByRecordFilter(referencedFieldMetadata.type)
    ) {
      const fieldMetadataType = referencedFieldMetadata.type;

      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Field type ${fieldMetadataType} cannot be used as a page layout filter source`,
        userFriendlyMessage: msg`This field type cannot be filtered`,
        value: fieldMetadataType,
      });

      return validationResult;
    }

    validationResult.errors.push(
      ...validatePageLayoutFilterDefaultValue({
        defaultValue: flatPageLayoutFilter.defaultValue,
        fieldMetadataType: referencedFieldMetadata.type,
      }),
    );

    return validationResult;
  }

  public validateFlatPageLayoutFilterDeletion({
    flatEntityToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatPageLayoutFilterMaps: optimisticFlatPageLayoutFilterMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.pageLayoutFilter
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
    },
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.pageLayoutFilter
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

    if (
      isDefined(flatEntityUpdate.fieldMetadataUniversalIdentifier) &&
      flatEntityUpdate.fieldMetadataUniversalIdentifier !==
        fromFlatPageLayoutFilter.fieldMetadataUniversalIdentifier
    ) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Page layout filter source field cannot be changed after creation`,
        userFriendlyMessage: msg`The source field of a filter cannot be changed`,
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

    if (flatEntityUpdate.defaultValue === undefined) {
      return validationResult;
    }

    const referencedFieldMetadata = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        fromFlatPageLayoutFilter.fieldMetadataUniversalIdentifier,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (!isDefined(referencedFieldMetadata)) {
      validationResult.errors.push({
        code: PageLayoutFilterExceptionCode.INVALID_PAGE_LAYOUT_FILTER_DATA,
        message: t`Field metadata not found`,
        userFriendlyMessage: msg`Field metadata not found`,
      });

      return validationResult;
    }

    validationResult.errors.push(
      ...validatePageLayoutFilterDefaultValue({
        defaultValue: flatEntityUpdate.defaultValue,
        fieldMetadataType: referencedFieldMetadata.type,
      }),
    );

    return validationResult;
  }
}
