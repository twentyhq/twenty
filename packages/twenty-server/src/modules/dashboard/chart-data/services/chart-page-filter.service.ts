import { Injectable } from '@nestjs/common';

import {
  FeatureFlagKey,
  FieldMetadataType,
  WidgetType,
} from 'twenty-shared/types';
import {
  buildPageFilterRecordFilters,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { resolveFlatFieldMetadataOptions } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/resolve-flat-field-metadata-options.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatFieldMetadataOfTypes } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-types.util';
import { PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS } from 'src/engine/metadata-modules/flat-page-layout-filter/constants/page-layout-types-supporting-filters.constant';
import { validatePageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-default-value.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { getActivePageLayoutFilterBindingsWithValidTarget } from 'src/engine/metadata-modules/page-layout-filter/utils/get-active-page-layout-filter-bindings-with-valid-target.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { type ChartDataInput } from 'src/modules/dashboard/chart-data/dtos/inputs/chart-data.input';
import {
  ChartDataException,
  ChartDataExceptionCode,
} from 'src/modules/dashboard/chart-data/exceptions/chart-data.exception';

@Injectable()
export class ChartPageFilterService {
  constructor(
    private readonly featureFlagService: FeatureFlagService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async resolvePageFilterRecordFiltersOrThrow({
    workspaceId,
    objectMetadataId,
    configurationType,
    widgetId,
    pageFilterValues,
    userTimezone,
    flatFieldMetadataMaps,
  }: Pick<ChartDataInput, 'widgetId' | 'pageFilterValues'> & {
    workspaceId: string;
    objectMetadataId: string;
    configurationType: WidgetConfigurationType;
    userTimezone: string;
    flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
  }) {
    if (
      !isNonEmptyArray(pageFilterValues) ||
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_DASHBOARD_FILTERS_ENABLED,
        workspaceId,
      ))
    ) {
      return;
    }

    if (!isDefined(widgetId)) {
      throw new ChartDataException(
        'Dashboard filter values require a chart widget ID',
        ChartDataExceptionCode.INVALID_WIDGET_CONFIGURATION,
      );
    }

    const maps =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutWidgetMaps',
            'flatPageLayoutTabMaps',
            'flatPageLayoutMaps',
            'flatPageLayoutFilterMaps',
            'flatPageLayoutFilterBindingMaps',
            'flatFieldMetadataOptionMaps',
          ],
        },
      );

    const rawWidget = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: widgetId.toLowerCase(),
      flatEntityMaps: maps.flatPageLayoutWidgetMaps,
    });

    if (!isDefined(rawWidget) || isDefined(rawWidget.deletedAt)) {
      throw new ChartDataException(
        'Chart widget was not found',
        ChartDataExceptionCode.WIDGET_NOT_FOUND,
      );
    }

    const widget = resolveEffectiveFlatEntity({
      metadataName: 'pageLayoutWidget',
      flatEntity: rawWidget,
    });
    const configuration = widget.configuration;

    if (
      !widget.isActive ||
      widget.type !== WidgetType.GRAPH ||
      widget.objectMetadataId !== objectMetadataId ||
      configuration.configurationType !== configurationType ||
      (configuration.configurationType !== WidgetConfigurationType.BAR_CHART &&
        configuration.configurationType !==
          WidgetConfigurationType.LINE_CHART &&
        configuration.configurationType !== WidgetConfigurationType.PIE_CHART)
    ) {
      throw new ChartDataException(
        'Dashboard filter values require a matching saved chart',
        ChartDataExceptionCode.INVALID_WIDGET_CONFIGURATION,
      );
    }

    const tab = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: widget.pageLayoutTabId,
      flatEntityMaps: maps.flatPageLayoutTabMaps,
    });
    const layout = isDefined(tab)
      ? maps.flatPageLayoutMaps.byUniversalIdentifier[
          tab.pageLayoutUniversalIdentifier
        ]
      : undefined;

    if (
      !isDefined(layout) ||
      isDefined(layout.deletedAt) ||
      !PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS.includes(layout.type)
    ) {
      return [];
    }

    const valueByFilterId = new Map(
      pageFilterValues.map(({ pageLayoutFilterId, operand, value }) => [
        pageLayoutFilterId.toLowerCase(),
        { operand, value },
      ]),
    );
    const bindings = getActivePageLayoutFilterBindingsWithValidTarget({
      filterIds: [...valueByFilterId.keys()],
      flatPageLayoutFilterBindingMaps: maps.flatPageLayoutFilterBindingMaps,
      flatEntityMaps: { ...maps, flatFieldMetadataMaps },
    }).filter(({ pageLayoutWidgetId }) => pageLayoutWidgetId === widget.id);
    const hasInvalidValue = bindings.some(({ pageLayoutFilterId }) => {
      const filter = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: pageLayoutFilterId,
        flatEntityMaps: maps.flatPageLayoutFilterMaps,
      });

      return (
        !isDefined(filter) ||
        isNonEmptyArray(
          validatePageLayoutFilterDefaultValue({
            type: filter.type,
            defaultValue: valueByFilterId.get(pageLayoutFilterId),
          }),
        )
      );
    });

    if (hasInvalidValue) {
      throw new ChartDataException(
        'Invalid dashboard filter value',
        ChartDataExceptionCode.INVALID_WIDGET_CONFIGURATION,
      );
    }

    return buildPageFilterRecordFilters({
      bindings: bindings.flatMap(
        ({
          pageLayoutFilterId,
          fieldMetadataId,
          relationTargetFieldMetadataId,
        }) => {
          const filteredField = findFlatEntityByIdInFlatEntityMaps({
            flatEntityId: relationTargetFieldMetadataId ?? fieldMetadataId,
            flatEntityMaps: flatFieldMetadataMaps,
          });

          if (!isDefined(filteredField)) {
            return [];
          }

          return [
            {
              pageLayoutFilterId,
              fieldMetadataId,
              relationTargetFieldMetadataId,
              fieldType: filteredField.type,
              optionValues: isFlatFieldMetadataOfTypes(filteredField, [
                FieldMetadataType.SELECT,
                FieldMetadataType.MULTI_SELECT,
              ])
                ? (
                    resolveFlatFieldMetadataOptions({
                      flatFieldMetadata: filteredField,
                      flatFieldMetadataOptionMaps:
                        maps.flatFieldMetadataOptionMaps,
                    }) ?? []
                  ).map((option) => option.value)
                : undefined,
            },
          ];
        },
      ),
      values: [...valueByFilterId].map(([pageLayoutFilterId, value]) => ({
        pageLayoutFilterId,
        ...value,
      })),
      timeZone: userTimezone,
    });
  }
}
