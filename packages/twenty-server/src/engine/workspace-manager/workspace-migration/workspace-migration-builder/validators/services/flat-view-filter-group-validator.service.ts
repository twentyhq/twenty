import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { ViewFilterGroupExceptionCode } from 'src/engine/metadata-modules/view-filter-group/exceptions/view-filter-group.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { validateFlatEntityCircularDependency } from 'src/engine/workspace-manager/workspace-migration/utils/validate-flat-entity-circular-dependency.util';
import {
  type FailedFlatEntityValidation,
  type FlatEntityValidationError,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityCreationValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-creation-validation-args.type';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';

import { getEffectiveUniversalFlatEntityUpdate } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-effective-universal-flat-entity-update.util';
import { getViewFilterGroupMapsToValidateAgainst } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-view-filter-group-maps-to-validate-against.util';

// View filter groups can have at most 2 levels of nesting (root and one child level)
const VIEW_FILTER_GROUP_MAX_DEPTH = 2;

@Injectable()
export class FlatViewFilterGroupValidatorService {
  constructor() {}

  private getCircularDependencyValidationErrors({
    viewFilterGroupUniversalIdentifier,
    parentViewFilterGroupUniversalIdentifier,
    flatViewFilterGroupMaps,
  }: {
    viewFilterGroupUniversalIdentifier: string;
    parentViewFilterGroupUniversalIdentifier: string;
    flatViewFilterGroupMaps: MetadataUniversalFlatEntityMaps<'viewFilterGroup'>;
  }): FlatEntityValidationError<ViewFilterGroupExceptionCode>[] {
    const circularDependencyResult = validateFlatEntityCircularDependency({
      flatEntityUniversalIdentifier: viewFilterGroupUniversalIdentifier,
      flatEntityParentUniversalIdentifier:
        parentViewFilterGroupUniversalIdentifier,
      maxDepth: VIEW_FILTER_GROUP_MAX_DEPTH,
      parentUniversalIdentifierKey: 'parentViewFilterGroupUniversalIdentifier',
      flatEntityMaps: flatViewFilterGroupMaps,
    });

    if (circularDependencyResult.status === 'success') {
      return [];
    }

    switch (circularDependencyResult.reason) {
      case 'self_reference':
        return [
          {
            code: ViewFilterGroupExceptionCode.CIRCULAR_DEPENDENCY,
            message: t`View filter group cannot be its own parent`,
            userFriendlyMessage: msg`View filter group cannot be its own parent`,
          },
        ];
      case 'circular_dependency':
        return [
          {
            code: ViewFilterGroupExceptionCode.CIRCULAR_DEPENDENCY,
            message: t`Circular dependency detected in view filter group hierarchy`,
            userFriendlyMessage: msg`Circular dependency detected in view filter group hierarchy`,
          },
        ];
      case 'max_depth_exceeded':
        return [
          {
            code: ViewFilterGroupExceptionCode.MAX_DEPTH_EXCEEDED,
            message: t`View filter group hierarchy exceeds maximum depth of ${VIEW_FILTER_GROUP_MAX_DEPTH}`,
            userFriendlyMessage: msg`View filter group hierarchy exceeds maximum depth of ${VIEW_FILTER_GROUP_MAX_DEPTH}`,
          },
        ];
    }
  }

  private getParentOnAnotherViewValidationErrors({
    parentViewFilterGroupUniversalIdentifier,
    viewUniversalIdentifier,
    finalFlatViewFilterGroupMaps,
  }: {
    parentViewFilterGroupUniversalIdentifier: string;
    viewUniversalIdentifier: string;
    finalFlatViewFilterGroupMaps: MetadataUniversalFlatEntityMaps<'viewFilterGroup'>;
  }): FlatEntityValidationError<ViewFilterGroupExceptionCode>[] {
    const finalParentViewFilterGroup = findFlatEntityByUniversalIdentifier({
      universalIdentifier: parentViewFilterGroupUniversalIdentifier,
      flatEntityMaps: finalFlatViewFilterGroupMaps,
    });

    if (
      !isDefined(finalParentViewFilterGroup) ||
      finalParentViewFilterGroup.viewUniversalIdentifier ===
        viewUniversalIdentifier
    ) {
      return [];
    }

    return [
      {
        code: ViewFilterGroupExceptionCode.INVALID_VIEW_FILTER_GROUP_DATA,
        message: t`Parent view filter group must belong to the same view`,
        userFriendlyMessage: msg`Parent view filter group must belong to the same view`,
      },
    ];
  }

  private getChildrenLeftOnPreviousViewValidationErrors({
    existingViewFilterGroup,
    viewUniversalIdentifier,
    finalFlatViewFilterGroupMaps,
  }: {
    existingViewFilterGroup: Pick<
      MetadataUniversalFlatEntity<'viewFilterGroup'>,
      | 'universalIdentifier'
      | 'childViewFilterGroupUniversalIdentifiers'
      | 'viewFilterUniversalIdentifiers'
    >;
    viewUniversalIdentifier: string;
    finalFlatViewFilterGroupMaps: MetadataUniversalFlatEntityMaps<'viewFilterGroup'>;
  }): FlatEntityValidationError<ViewFilterGroupExceptionCode>[] {
    const isChildViewFilterGroupLeftBehind =
      existingViewFilterGroup.childViewFilterGroupUniversalIdentifiers.some(
        (childViewFilterGroupUniversalIdentifier) => {
          const finalChildViewFilterGroup = findFlatEntityByUniversalIdentifier(
            {
              universalIdentifier: childViewFilterGroupUniversalIdentifier,
              flatEntityMaps: finalFlatViewFilterGroupMaps,
            },
          );

          return (
            isDefined(finalChildViewFilterGroup) &&
            finalChildViewFilterGroup.parentViewFilterGroupUniversalIdentifier ===
              existingViewFilterGroup.universalIdentifier &&
            finalChildViewFilterGroup.viewUniversalIdentifier !==
              viewUniversalIdentifier
          );
        },
      );

    if (
      !isChildViewFilterGroupLeftBehind &&
      !isNonEmptyArray(existingViewFilterGroup.viewFilterUniversalIdentifiers)
    ) {
      return [];
    }

    return [
      {
        code: ViewFilterGroupExceptionCode.INVALID_VIEW_FILTER_GROUP_DATA,
        message: t`View filter group cannot move to another view while it has filters or child groups on its current view`,
        userFriendlyMessage: msg`View filter group cannot move to another view while it has filters or child groups on its current view`,
      },
    ];
  }

  validateFlatViewFilterGroupCreation({
    flatEntityToValidate: flatViewFilterGroupToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatViewFilterGroupMaps,
      flatViewMaps,
    },
    remainingFlatEntityMapsToValidate,
    finalFlatEntityMaps: declaredFinalFlatEntityMaps,
    buildOptions,
  }: FlatEntityCreationValidationArgs<
    typeof ALL_METADATA_NAME.viewFilterGroup
  >): FailedFlatEntityValidation<'viewFilterGroup', 'create'> {
    const [optimisticFlatViewFilterGroupMaps, finalFlatEntityMaps] = [
      flatViewFilterGroupMaps,
      declaredFinalFlatEntityMaps,
    ].map((flatEntityMaps) =>
      getViewFilterGroupMapsToValidateAgainst({ flatEntityMaps, buildOptions }),
    );

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatViewFilterGroupToValidate.universalIdentifier,
      },
      metadataName: 'viewFilterGroup',
      type: 'create',
    });

    const existingViewFilterGroup = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatViewFilterGroupToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatViewFilterGroupMaps,
    });

    if (isDefined(existingViewFilterGroup)) {
      validationResult.errors.push({
        code: ViewFilterGroupExceptionCode.INVALID_VIEW_FILTER_GROUP_DATA,
        message: t`View filter group with this universal identifier already exists`,
        userFriendlyMessage: msg`View filter group already exists`,
      });
    }

    const referencedView = findFlatEntityByUniversalIdentifier({
      universalIdentifier:
        flatViewFilterGroupToValidate.viewUniversalIdentifier,
      flatEntityMaps: flatViewMaps,
    });

    if (!isDefined(referencedView)) {
      validationResult.errors.push({
        code: ViewFilterGroupExceptionCode.VIEW_NOT_FOUND,
        message: t`View not found`,
        userFriendlyMessage: msg`View not found`,
      });
    }

    if (
      isDefined(
        flatViewFilterGroupToValidate.parentViewFilterGroupUniversalIdentifier,
      )
    ) {
      const circularDependencyErrors =
        this.getCircularDependencyValidationErrors({
          viewFilterGroupUniversalIdentifier:
            flatViewFilterGroupToValidate.universalIdentifier,
          parentViewFilterGroupUniversalIdentifier:
            flatViewFilterGroupToValidate.parentViewFilterGroupUniversalIdentifier,
          flatViewFilterGroupMaps: optimisticFlatViewFilterGroupMaps,
        });

      if (circularDependencyErrors.length > 0) {
        validationResult.errors.push(...circularDependencyErrors);
      }

      const referencedParentInOptimistic = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          flatViewFilterGroupToValidate.parentViewFilterGroupUniversalIdentifier,
        flatEntityMaps: optimisticFlatViewFilterGroupMaps,
      });

      const referencedParentInRemaining = findFlatEntityByUniversalIdentifier({
        universalIdentifier:
          flatViewFilterGroupToValidate.parentViewFilterGroupUniversalIdentifier,
        flatEntityMaps: remainingFlatEntityMapsToValidate,
      });

      if (
        !isDefined(referencedParentInOptimistic) &&
        !isDefined(referencedParentInRemaining)
      ) {
        validationResult.errors.push({
          code: ViewFilterGroupExceptionCode.VIEW_FILTER_GROUP_NOT_FOUND,
          message: t`Parent view filter group not found`,
          userFriendlyMessage: msg`Parent view filter group not found`,
        });
      }

      validationResult.errors.push(
        ...this.getParentOnAnotherViewValidationErrors({
          parentViewFilterGroupUniversalIdentifier:
            flatViewFilterGroupToValidate.parentViewFilterGroupUniversalIdentifier,
          viewUniversalIdentifier:
            flatViewFilterGroupToValidate.viewUniversalIdentifier,
          finalFlatViewFilterGroupMaps: finalFlatEntityMaps,
        }),
      );
    }

    return validationResult;
  }

  validateFlatViewFilterGroupDeletion({
    flatEntityToValidate: flatViewFilterGroupToValidate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatViewFilterGroupMaps: optimisticFlatViewFilterGroupMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.viewFilterGroup
  >): FailedFlatEntityValidation<'viewFilterGroup', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatViewFilterGroupToValidate.universalIdentifier,
      },
      metadataName: 'viewFilterGroup',
      type: 'delete',
    });

    const existingViewFilterGroup = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatViewFilterGroupToValidate.universalIdentifier,
      flatEntityMaps: optimisticFlatViewFilterGroupMaps,
    });

    if (!isDefined(existingViewFilterGroup)) {
      validationResult.errors.push({
        code: ViewFilterGroupExceptionCode.VIEW_FILTER_GROUP_NOT_FOUND,
        message: t`View filter group not found`,
        userFriendlyMessage: msg`View filter group not found`,
      });
    }

    return validationResult;
  }

  validateFlatViewFilterGroupUpdate({
    universalIdentifier,
    flatEntityUpdate,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatViewFilterGroupMaps,
    },
    finalFlatEntityMaps: declaredFinalFlatEntityMaps,
    buildOptions,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.viewFilterGroup
  >): FailedFlatEntityValidation<'viewFilterGroup', 'update'> {
    const existingViewFilterGroup = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: flatViewFilterGroupMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'viewFilterGroup',
      type: 'update',
    });

    if (!isDefined(existingViewFilterGroup)) {
      validationResult.errors.push({
        code: ViewFilterGroupExceptionCode.VIEW_FILTER_GROUP_NOT_FOUND,
        message: t`View filter group not found`,
        userFriendlyMessage: msg`View filter group not found`,
      });

      return validationResult;
    }

    const [optimisticFlatViewFilterGroupMaps, finalFlatEntityMaps] = [
      flatViewFilterGroupMaps,
      declaredFinalFlatEntityMaps,
    ].map((flatEntityMaps) =>
      getViewFilterGroupMapsToValidateAgainst({ flatEntityMaps, buildOptions }),
    );

    const effectiveUpdate = getEffectiveUniversalFlatEntityUpdate({
      metadataName: 'viewFilterGroup',
      existingUniversalFlatEntity: existingViewFilterGroup,
      flatEntityUpdate,
    });
    const updatedViewFilterGroup =
      effectiveUpdate?.effectiveUniversalFlatEntity ?? {
        ...existingViewFilterGroup,
        ...flatEntityUpdate,
      };
    const isParentUpdated = (
      effectiveUpdate?.changedProperties ?? Object.keys(flatEntityUpdate)
    ).includes('parentViewFilterGroupUniversalIdentifier');

    if (!isDefined(updatedViewFilterGroup.logicalOperator)) {
      validationResult.errors.push({
        code: ViewFilterGroupExceptionCode.INVALID_VIEW_FILTER_GROUP_DATA,
        message: t`View filter group logical operator is required`,
        userFriendlyMessage: msg`View filter group logical operator is required`,
      });
    }

    if (
      isDefined(
        updatedViewFilterGroup.parentViewFilterGroupUniversalIdentifier,
      ) &&
      (isParentUpdated || 'viewUniversalIdentifier' in flatEntityUpdate)
    ) {
      validationResult.errors.push(
        ...this.getParentOnAnotherViewValidationErrors({
          parentViewFilterGroupUniversalIdentifier:
            updatedViewFilterGroup.parentViewFilterGroupUniversalIdentifier,
          viewUniversalIdentifier:
            updatedViewFilterGroup.viewUniversalIdentifier,
          finalFlatViewFilterGroupMaps: finalFlatEntityMaps,
        }),
      );
    }

    if ('viewUniversalIdentifier' in flatEntityUpdate) {
      validationResult.errors.push(
        ...this.getChildrenLeftOnPreviousViewValidationErrors({
          existingViewFilterGroup,
          viewUniversalIdentifier:
            updatedViewFilterGroup.viewUniversalIdentifier,
          finalFlatViewFilterGroupMaps: finalFlatEntityMaps,
        }),
      );
    }

    const newParentViewFilterGroupUniversalIdentifier =
      updatedViewFilterGroup.parentViewFilterGroupUniversalIdentifier;

    if (
      !isParentUpdated ||
      !isDefined(newParentViewFilterGroupUniversalIdentifier)
    ) {
      return validationResult;
    }

    const circularDependencyErrors = this.getCircularDependencyValidationErrors(
      {
        viewFilterGroupUniversalIdentifier:
          existingViewFilterGroup.universalIdentifier,
        parentViewFilterGroupUniversalIdentifier:
          newParentViewFilterGroupUniversalIdentifier,
        flatViewFilterGroupMaps: optimisticFlatViewFilterGroupMaps,
      },
    );

    if (circularDependencyErrors.length > 0) {
      validationResult.errors.push(...circularDependencyErrors);
    }

    const referencedParentViewFilterGroup = findFlatEntityByUniversalIdentifier(
      {
        universalIdentifier: newParentViewFilterGroupUniversalIdentifier,
        flatEntityMaps: optimisticFlatViewFilterGroupMaps,
      },
    );

    if (!isDefined(referencedParentViewFilterGroup)) {
      validationResult.errors.push({
        code: ViewFilterGroupExceptionCode.VIEW_FILTER_GROUP_NOT_FOUND,
        message: t`Parent view filter group not found`,
        userFriendlyMessage: msg`Parent view filter group not found`,
      });
    }

    return validationResult;
  }
}
