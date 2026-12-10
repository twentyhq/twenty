import { msg, t } from '@lingui/core/macro';
import { PageLayoutType, ViewType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';
import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { type FlatPageLayoutWidgetValidationError } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget-validation-error.type';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { PageLayoutWidgetExceptionCode } from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';

export const validateFieldsFlatPageLayoutWidget = ({
  flatEntityToValidate,
  optimisticFlatEntityMapsAndRelatedFlatEntityMaps: {
    flatPageLayoutTabMaps,
    flatPageLayoutMaps,
    flatViewMaps,
  },
}: UniversalFlatEntityValidationArgs<'pageLayoutWidget'>): FlatPageLayoutWidgetValidationError[] => {
  const widget = resolveEffectiveUniversalFlatEntity({
    metadataName: 'pageLayoutWidget',
    universalFlatEntity: flatEntityToValidate,
  });
  const { universalConfiguration, title: widgetTitle } = widget;
  const errors: FlatPageLayoutWidgetValidationError[] = [];

  if (!isDefined(universalConfiguration)) {
    errors.push({
      code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
      message: t`Configuration is required for fields widget "${widgetTitle}"`,
      userFriendlyMessage: msg`Configuration is required for fields widget`,
    });

    return errors;
  }

  if (
    universalConfiguration.configurationType !== WidgetConfigurationType.FIELDS
  ) {
    const actualString =
      universalConfiguration.configurationType?.toString() ?? 'undefined';

    errors.push({
      code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
      message: t`Invalid configuration type for fields widget "${widgetTitle}". Expected FIELDS, got ${actualString}`,
      userFriendlyMessage: msg`Invalid configuration type for fields widget`,
      value: universalConfiguration.configurationType,
    });

    return errors;
  }

  const { newFieldDefaultVisibility, viewUniversalIdentifier } =
    universalConfiguration;

  if (
    isDefined(newFieldDefaultVisibility) &&
    typeof newFieldDefaultVisibility !== 'boolean'
  ) {
    errors.push({
      code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
      message: t`Invalid newFieldDefaultVisibility for fields widget "${widgetTitle}". Expected a boolean`,
      userFriendlyMessage: msg`Invalid newFieldDefaultVisibility for fields widget`,
      value: newFieldDefaultVisibility,
    });
  }

  const tab =
    flatPageLayoutTabMaps.byUniversalIdentifier[
      widget.pageLayoutTabUniversalIdentifier
    ];
  const layout = isDefined(tab)
    ? flatPageLayoutMaps.byUniversalIdentifier[
        tab.pageLayoutUniversalIdentifier
      ]
    : undefined;
  if (
    layout?.type !== PageLayoutType.RECORD_PAGE ||
    !isDefined(layout.objectMetadataUniversalIdentifier) ||
    (isDefined(widget.objectMetadataUniversalIdentifier) &&
      widget.objectMetadataUniversalIdentifier !==
        layout.objectMetadataUniversalIdentifier)
  ) {
    errors.push({
      code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
      message: t`Fields widgets require a record page for the selected object.`,
      userFriendlyMessage: msg`Fields widgets require a record page for the selected object.`,
    });
    return errors;
  }

  if (isDefined(viewUniversalIdentifier)) {
    const storedView =
      flatViewMaps.byUniversalIdentifier[viewUniversalIdentifier];
    const view = isDefined(storedView)
      ? resolveEffectiveUniversalFlatEntity({
          metadataName: 'view',
          universalFlatEntity: storedView,
        })
      : undefined;
    if (
      view?.type !== ViewType.FIELDS_WIDGET ||
      !view.isActive ||
      view.isPrivate ||
      isDefined(view.deletedAt) ||
      view.objectMetadataUniversalIdentifier !==
        layout.objectMetadataUniversalIdentifier
    ) {
      errors.push({
        code: PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        message: t`Choose a shared Fields widget view on the record page object.`,
        userFriendlyMessage: msg`Choose a shared Fields widget view on the record page object.`,
        value: viewUniversalIdentifier,
      });
    }
  }

  return errors;
};
