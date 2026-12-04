import { Injectable } from '@nestjs/common';

import {
  FeatureFlagKey,
  FieldMetadataType,
  ViewFilterOperand,
  WidgetType,
} from 'twenty-shared/types';
import {
  isDefined,
  isNonEmptyArray,
  instantFilterValueSchema,
  plainDateFilterValueSchema,
  type RecordFilter,
} from 'twenty-shared/utils';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { validatePageLayoutFilterBindingTarget } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-target.util';
import { PAGE_LAYOUT_TYPES_SUPPORTING_FILTERS } from 'src/engine/metadata-modules/flat-page-layout-filter/constants/page-layout-types-supporting-filters.constant';
import { validatePageLayoutFilterDefaultValue } from 'src/engine/metadata-modules/flat-page-layout-filter/validators/utils/validate-page-layout-filter-default-value.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { getPageLayoutFilterBindings } from 'src/engine/metadata-modules/page-layout-filter/utils/get-page-layout-filter-bindings.util';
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

  async resolve({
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
    configurationType?: WidgetConfigurationType;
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

    const recordFilters: Omit<RecordFilter, 'id'>[] = [];
    const chartFilter = configuration.filter;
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
      return { chartFilter, recordFilters };
    }

    const valueByFilterId = new Map(
      pageFilterValues.map((value) => [
        value.pageLayoutFilterId.toLowerCase(),
        value,
      ]),
    );
    const bindings = getPageLayoutFilterBindings({
      filterIds: [...valueByFilterId.keys()],
      flatPageLayoutFilterBindingMaps: maps.flatPageLayoutFilterBindingMaps,
    });

    for (const rawBinding of bindings) {
      if (rawBinding.pageLayoutWidgetId !== widget.id) {
        continue;
      }

      const binding = resolveEffectiveFlatEntity({
        metadataName: 'pageLayoutFilterBinding',
        flatEntity: rawBinding,
      });
      const pageFilterValue = valueByFilterId.get(binding.pageLayoutFilterId);

      if (
        !binding.isActive ||
        !isDefined(pageFilterValue?.value) ||
        isDefined(binding.relationTargetFieldMetadataId) ||
        isDefined(binding.subFieldName) ||
        isDefined(
          validatePageLayoutFilterBindingTarget({
            binding,
            flatEntityMaps: { ...maps, flatFieldMetadataMaps },
          }),
        )
      ) {
        continue;
      }

      const { operand, value } = pageFilterValue;

      if (
        isNonEmptyArray(
          validatePageLayoutFilterDefaultValue({ operand, value }),
        )
      ) {
        throw new ChartDataException(
          'Invalid dashboard date filter value',
          ChartDataExceptionCode.INVALID_WIDGET_CONFIGURATION,
        );
      }

      const field = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: binding.fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      });
      const isBoundaryOperand =
        operand === ViewFilterOperand.IS_AFTER ||
        operand === ViewFilterOperand.IS_BEFORE;
      let bindingValue = value;

      if (isBoundaryOperand) {
        const instant = instantFilterValueSchema.safeParse(value).data;

        if (
          field?.type === FieldMetadataType.DATE_TIME &&
          !isDefined(instant)
        ) {
          const date = plainDateFilterValueSchema.parse(value);

          bindingValue = date
            .toZonedDateTime(userTimezone)
            .toInstant()
            .toString();
        } else if (
          field?.type === FieldMetadataType.DATE &&
          isDefined(instant)
        ) {
          bindingValue = instant
            .toZonedDateTimeISO(userTimezone)
            .toPlainDate()
            .toString();
        }
      }

      recordFilters.push({
        fieldMetadataId: binding.fieldMetadataId,
        operand,
        value: bindingValue,
      });
    }

    return { chartFilter, recordFilters };
  }
}
