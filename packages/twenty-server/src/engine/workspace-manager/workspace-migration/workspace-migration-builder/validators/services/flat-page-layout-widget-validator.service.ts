import { Injectable } from '@nestjs/common';

import { msg, t } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import {
  PageLayoutTabLayoutMode,
  PageLayoutWidgetPosition,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { validateTabViewportConstraints } from 'src/engine/metadata-modules/flat-page-layout-widget/validators/utils/validate-tab-viewport-constraints.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { FlatPageLayoutWidgetTypeValidatorService } from 'src/engine/metadata-modules/flat-page-layout-widget/services/flat-page-layout-widget-type-validator.service';
import { PageLayoutTabExceptionCode } from 'src/engine/metadata-modules/page-layout-tab/exceptions/page-layout-tab.exception';
import { PageLayoutWidgetExceptionCode } from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { validatePageLayoutWidgetGridPosition } from 'src/engine/metadata-modules/page-layout-widget/utils/validate-page-layout-widget-grid-position.util';
import { validatePageLayoutWidgetVerticalListPosition } from 'src/engine/metadata-modules/page-layout-widget/utils/validate-page-layout-widget-vertical-list-position.util';
import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type UniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-tab.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';
import {
  FailedFlatEntityValidation,
  FlatEntityValidationError,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';
import { type FlatEntityCreationValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-creation-validation-args.type';
import { FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { validatePageLayoutConditionalAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-page-layout-conditional-availability.util';
import { validateUpdatedPageLayoutConditionalAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/validate-updated-page-layout-conditional-availability.util';

type EffectivePageLayoutWidget = Omit<
  UniversalFlatPageLayoutWidget,
  'pageLayoutTabUniversalIdentifier'
> & {
  pageLayoutTabUniversalIdentifier: string | null;
};

@Injectable()
export class FlatPageLayoutWidgetValidatorService {
  constructor(
    private readonly flatPageLayoutWidgetTypeValidatorService: FlatPageLayoutWidgetTypeValidatorService,
  ) {}

  public async validateFlatPageLayoutWidgetUpdate({
    universalIdentifier,
    flatEntityUpdate,
    finalFlatEntityMaps,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    additionalCacheDataMaps,
    workspaceId,
    buildOptions,
  }: FlatEntityUpdateValidationArgs<
    typeof ALL_METADATA_NAME.pageLayoutWidget
  >): Promise<FailedFlatEntityValidation<'pageLayoutWidget', 'update'>> {
    const existingFlatPageLayoutWidget = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps:
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutWidgetMaps,
    });

    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'pageLayoutWidget',
      type: 'update',
    });

    if (!isDefined(existingFlatPageLayoutWidget)) {
      validationResult.errors.push({
        code: PageLayoutWidgetExceptionCode.PAGE_LAYOUT_WIDGET_NOT_FOUND,
        message: t`Page layout widget to update not found`,
        userFriendlyMessage: msg`Page layout widget to update not found`,
      });

      return validationResult;
    }

    const updatedFlatPageLayoutWidget = {
      ...existingFlatPageLayoutWidget,
      ...flatEntityUpdate,
    };

    const effectiveWidget = this.getEffectiveWidget(
      updatedFlatPageLayoutWidget,
    );
    const effectivePageLayoutTabUniversalIdentifier =
      effectiveWidget.pageLayoutTabUniversalIdentifier;

    validationResult.flatEntityMinimalInformation = {
      ...validationResult.flatEntityMinimalInformation,
      pageLayoutTabUniversalIdentifier:
        effectivePageLayoutTabUniversalIdentifier ?? undefined,
    };

    const referencedPageLayoutTab = isDefined(
      effectivePageLayoutTabUniversalIdentifier,
    )
      ? findFlatEntityByUniversalIdentifier({
          universalIdentifier: effectivePageLayoutTabUniversalIdentifier,
          flatEntityMaps:
            optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutTabMaps,
        })
      : undefined;

    if (
      isDefined(effectivePageLayoutTabUniversalIdentifier) &&
      !isDefined(referencedPageLayoutTab)
    ) {
      validationResult.errors.push({
        code: PageLayoutTabExceptionCode.PAGE_LAYOUT_TAB_NOT_FOUND,
        message: t`Page layout tab not found`,
        userFriendlyMessage: msg`Page layout tab not found`,
      });
    }

    const positionErrors = this.validatePosition({
      position: effectiveWidget.position,
      pageLayoutTab: referencedPageLayoutTab,
      widgetTitle: updatedFlatPageLayoutWidget.title,
    });

    validationResult.errors.push(...positionErrors);
    validationResult.errors.push(
      ...validateTabViewportConstraints({
        widget: effectiveWidget,
        pageLayoutTab: referencedPageLayoutTab,
        relatedWidgets: Object.values(
          finalFlatEntityMaps.byUniversalIdentifier,
        ).filter(isDefined),
      }),
    );

    const typeSpecificityErrors =
      this.flatPageLayoutWidgetTypeValidatorService.validateFlatPageLayoutWidgetTypeSpecificitiesForUpdate(
        {
          flatEntityToValidate: updatedFlatPageLayoutWidget,
          optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
          update: flatEntityUpdate,
          additionalCacheDataMaps,
          workspaceId,
          buildOptions,
          remainingFlatEntityMapsToValidate:
            optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutWidgetMaps,
        },
      );

    validationResult.errors.push(...typeSpecificityErrors);

    const previousEffectiveWidget = this.getEffectiveWidget(
      existingFlatPageLayoutWidget,
    );

    validationResult.errors.push(
      ...validateUpdatedPageLayoutConditionalAvailability({
        metadataName: 'pageLayoutWidget',
        declared: {
          conditionalAvailability: flatEntityUpdate.conditionalAvailability,
          objectMetadataUniversalIdentifier:
            this.getPageLayoutTabObjectMetadataUniversalIdentifier({
              pageLayoutTab:
                optimisticFlatEntityMapsAndRelatedFlatEntityMaps
                  .flatPageLayoutTabMaps.byUniversalIdentifier[
                  updatedFlatPageLayoutWidget.pageLayoutTabUniversalIdentifier
                ],
              flatPageLayoutMaps:
                optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutMaps,
            }),
        },
        effective: {
          conditionalAvailability: effectiveWidget.conditionalAvailability,
          objectMetadataUniversalIdentifier:
            this.getPageLayoutTabObjectMetadataUniversalIdentifier({
              pageLayoutTab: referencedPageLayoutTab,
              flatPageLayoutMaps:
                optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutMaps,
            }),
        },
        previousEffectiveRule: previousEffectiveWidget.conditionalAvailability,
        flatEntityMaps: optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
      }),
    );

    return validationResult;
  }

  public validateFlatPageLayoutWidgetDeletion({
    flatEntityToValidate: { universalIdentifier },
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
      flatPageLayoutWidgetMaps: optimisticFlatPageLayoutWidgetMaps,
    },
  }: UniversalFlatEntityValidationArgs<
    typeof ALL_METADATA_NAME.pageLayoutWidget
  >): FailedFlatEntityValidation<'pageLayoutWidget', 'delete'> {
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
      },
      metadataName: 'pageLayoutWidget',
      type: 'delete',
    });

    const existingFlatPageLayoutWidget = findFlatEntityByUniversalIdentifier({
      universalIdentifier,
      flatEntityMaps: optimisticFlatPageLayoutWidgetMaps,
    });

    if (!isDefined(existingFlatPageLayoutWidget)) {
      validationResult.errors.push({
        code: PageLayoutWidgetExceptionCode.PAGE_LAYOUT_WIDGET_NOT_FOUND,
        message: t`Page layout widget to delete not found`,
        userFriendlyMessage: msg`Page layout widget to delete not found`,
      });

      return validationResult;
    }

    return validationResult;
  }

  public async validateFlatPageLayoutWidgetCreation({
    finalFlatEntityMaps,
    flatEntityToValidate: flatPageLayoutWidgetToValidate,
    additionalCacheDataMaps,
    optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
    workspaceId,
    buildOptions,
    remainingFlatEntityMapsToValidate,
  }: FlatEntityCreationValidationArgs<
    typeof ALL_METADATA_NAME.pageLayoutWidget
  >): Promise<FailedFlatEntityValidation<'pageLayoutWidget', 'create'>> {
    const effectiveWidget = this.getEffectiveWidget(
      flatPageLayoutWidgetToValidate,
    );
    const validationResult = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatPageLayoutWidgetToValidate.universalIdentifier,
        pageLayoutTabUniversalIdentifier:
          flatPageLayoutWidgetToValidate.pageLayoutTabUniversalIdentifier,
      },
      metadataName: 'pageLayoutWidget',
      type: 'create',
    });

    const existingFlatPageLayoutWidget = findFlatEntityByUniversalIdentifier({
      universalIdentifier: flatPageLayoutWidgetToValidate.universalIdentifier,
      flatEntityMaps:
        optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutWidgetMaps,
    });

    if (isDefined(existingFlatPageLayoutWidget)) {
      const flatPageLayoutWidgetUniversalIdentifier =
        flatPageLayoutWidgetToValidate.universalIdentifier;

      validationResult.errors.push({
        code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        message: t`Page layout widget with universal identifier ${flatPageLayoutWidgetUniversalIdentifier} already exists`,
        userFriendlyMessage: msg`Page layout widget already exists`,
      });
    }

    const referencedPageLayoutTab = isDefined(
      effectiveWidget.pageLayoutTabUniversalIdentifier,
    )
      ? findFlatEntityByUniversalIdentifier({
          universalIdentifier: effectiveWidget.pageLayoutTabUniversalIdentifier,
          flatEntityMaps:
            optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutTabMaps,
        })
      : undefined;

    if (
      isDefined(effectiveWidget.pageLayoutTabUniversalIdentifier) &&
      !isDefined(referencedPageLayoutTab)
    ) {
      validationResult.errors.push({
        code: PageLayoutTabExceptionCode.PAGE_LAYOUT_TAB_NOT_FOUND,
        message: t`Page layout tab not found`,
        userFriendlyMessage: msg`Page layout tab not found`,
      });
    }

    const positionErrors = this.validatePosition({
      position: effectiveWidget.position,
      pageLayoutTab: referencedPageLayoutTab,
      widgetTitle: flatPageLayoutWidgetToValidate.title,
    });

    validationResult.errors.push(...positionErrors);
    validationResult.errors.push(
      ...validateTabViewportConstraints({
        widget: effectiveWidget,
        pageLayoutTab: referencedPageLayoutTab,
        relatedWidgets: Object.values(
          finalFlatEntityMaps.byUniversalIdentifier,
        ).filter(isDefined),
      }),
    );

    const typeSpecificityErrors =
      this.flatPageLayoutWidgetTypeValidatorService.validateFlatPageLayoutWidgetTypeSpecificitiesForCreation(
        {
          flatEntityToValidate: flatPageLayoutWidgetToValidate,
          optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
          additionalCacheDataMaps,
          workspaceId,
          buildOptions,
          remainingFlatEntityMapsToValidate,
        },
      );

    validationResult.errors.push(...typeSpecificityErrors);
    validationResult.errors.push(
      ...validatePageLayoutConditionalAvailability({
        conditionalAvailability: effectiveWidget.conditionalAvailability,
        metadataName: 'pageLayoutWidget',
        objectMetadataUniversalIdentifier:
          this.getPageLayoutTabObjectMetadataUniversalIdentifier({
            pageLayoutTab: referencedPageLayoutTab,
            flatPageLayoutMaps:
              optimisticFlatEntityMapsAndRelatedFlatEntityMaps.flatPageLayoutMaps,
          }),
        flatEntityMaps: optimisticFlatEntityMapsAndRelatedFlatEntityMaps,
      }),
    );

    return validationResult;
  }

  private getEffectiveWidget(
    widget: UniversalFlatPageLayoutWidget,
  ): EffectivePageLayoutWidget {
    return resolveEffectiveUniversalFlatEntity({
      metadataName: 'pageLayoutWidget',
      universalFlatEntity: widget,
    });
  }

  private getPageLayoutTabObjectMetadataUniversalIdentifier({
    pageLayoutTab,
    flatPageLayoutMaps,
  }: {
    pageLayoutTab:
      | Pick<UniversalFlatPageLayoutTab, 'pageLayoutUniversalIdentifier'>
      | undefined;
    flatPageLayoutMaps: Pick<
      AllUniversalFlatEntityMaps['flatPageLayoutMaps'],
      'byUniversalIdentifier'
    >;
  }): string | null | undefined {
    if (!isDefined(pageLayoutTab)) {
      return undefined;
    }

    return flatPageLayoutMaps.byUniversalIdentifier[
      pageLayoutTab.pageLayoutUniversalIdentifier
    ]?.objectMetadataUniversalIdentifier;
  }

  private validatePosition({
    position,
    pageLayoutTab,
    widgetTitle,
  }: {
    position: PageLayoutWidgetPosition | null | undefined;
    pageLayoutTab: UniversalFlatPageLayoutTab | undefined;
    widgetTitle: string;
  }): FlatEntityValidationError[] {
    if (!isDefined(position)) {
      return [];
    }

    const errors: FlatEntityValidationError[] = [];

    if (
      isDefined(pageLayoutTab) &&
      position.layoutMode !== pageLayoutTab.layoutMode
    ) {
      const layoutMode = position.layoutMode;
      const tabLayoutMode = pageLayoutTab.layoutMode;

      errors.push({
        code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        message: t`Position layoutMode "${layoutMode}" does not match tab layoutMode "${tabLayoutMode}"`,
        userFriendlyMessage: msg`Widget position type must match the tab layout mode`,
      });
    }

    switch (position.layoutMode) {
      case PageLayoutTabLayoutMode.GRID:
        errors.push(
          ...validatePageLayoutWidgetGridPosition(position, widgetTitle),
        );
        break;
      case PageLayoutTabLayoutMode.VERTICAL_LIST:
        errors.push(
          ...validatePageLayoutWidgetVerticalListPosition(
            position,
            widgetTitle,
          ),
        );
        break;
      case PageLayoutTabLayoutMode.CANVAS:
        break;
      default:
        errors.push({
          code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
          message: t`Invalid widget position layout mode`,
          userFriendlyMessage: msg`Invalid widget position layout mode`,
        });
    }

    return errors;
  }
}
