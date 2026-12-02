import {
  PageLayoutType,
  type ViewFieldRelationScope,
} from 'twenty-shared/types';
import {
  getViewLayoutFromViewType,
  isCurrentRecordViewFilter,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { sortByPositionInViewFilterGroup } from 'src/engine/metadata-modules/flat-view/utils/sort-by-position-in-view-filter-group.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { type PageLayoutWidgetViewToolContext } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import {
  type PageLayoutWidgetToolColumnRelationScopeOutput,
  type PageLayoutWidgetToolOutput,
  type PageLayoutWidgetToolViewOutput,
  type PageLayoutWidgetToolWidgetOutput,
} from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-tool-output.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { getPageLayoutWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout.util';
import { getPageLayoutWidgetVisibility } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-visibility.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

const findFieldName = ({
  fieldMetadataId,
  flatFieldMetadataMaps,
}: {
  fieldMetadataId: string | null | undefined;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): string | null =>
  isDefined(fieldMetadataId)
    ? (findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      })?.name ?? null)
    : null;

const getIsUIEditable = ({
  flatWidget,
  pageLayout,
}: Pick<PageLayoutWidgetViewToolContext, 'flatWidget' | 'pageLayout'>):
  | boolean
  | null => {
  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    )
  ) {
    return flatWidget.configuration.isUIEditable ?? true;
  }

  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.RECORD_TABLE,
    )
  ) {
    return (
      flatWidget.configuration.isUIEditable ??
      pageLayout.type === PageLayoutType.RECORD_PAGE
    );
  }

  return null;
};

const buildWidgetOutput = ({
  flatWidget,
  pageLayout,
  flatEntityMaps,
  isWidgetConditionalAvailabilityEnabled,
}: Pick<
  PageLayoutWidgetViewToolContext,
  | 'flatWidget'
  | 'pageLayout'
  | 'flatEntityMaps'
  | 'isWidgetConditionalAvailabilityEnabled'
>): PageLayoutWidgetToolWidgetOutput => {
  const { flatFieldMetadataMaps } = flatEntityMaps;

  const fieldConfiguration = isFlatPageLayoutWidgetConfigurationOfType(
    flatWidget,
    WidgetConfigurationType.FIELD,
  )
    ? flatWidget.configuration
    : undefined;

  return {
    id: flatWidget.id,
    title: flatWidget.title,
    type: flatWidget.type,
    pageLayoutId: pageLayout.id,
    pageLayoutType: pageLayout.type,
    pageLayoutTabId: flatWidget.pageLayoutTabId,
    position: flatWidget.position,
    pageObjectName: pageLayout.flatObjectMetadata?.nameSingular ?? null,
    layout: getPageLayoutWidgetLayout({
      flatWidget,
      flatViewMaps: flatEntityMaps.flatViewMaps,
    }),
    fieldName: findFieldName({
      fieldMetadataId: fieldConfiguration?.fieldMetadataId,
      flatFieldMetadataMaps,
    }),
    nestedRelationFieldName: findFieldName({
      fieldMetadataId: fieldConfiguration?.nestedRelationFieldMetadataId,
      flatFieldMetadataMaps,
    }),
    isUIEditable: getIsUIEditable({ flatWidget, pageLayout }),
    visibility: getPageLayoutWidgetVisibility({
      flatWidget,
      flatRoleMaps: flatEntityMaps.flatRoleMaps,
      isWidgetConditionalAvailabilityEnabled,
    }),
    configuration: Object.fromEntries(
      Object.entries(flatWidget.configuration).filter(
        ([key]) => key !== 'viewId',
      ),
    ),
  };
};

const buildColumnRelationScopeOutput = ({
  relationScope,
  toFieldName,
}: {
  relationScope: ViewFieldRelationScope;
  toFieldName: (fieldMetadataId: string | null | undefined) => string | null;
}): PageLayoutWidgetToolColumnRelationScopeOutput => ({
  filters: relationScope.filters.flatMap((filter) => {
    const fieldName = toFieldName(filter.fieldMetadataId);

    if (!isDefined(fieldName)) {
      return [];
    }

    return [
      {
        id: filter.id,
        fieldName,
        operand: filter.operand,
        value: filter.value,
        subFieldName: filter.subFieldName ?? null,
        relationTargetFieldName: toFieldName(
          filter.relationTargetFieldMetadataId,
        ),
        filterGroupId: filter.filterGroupId ?? null,
      },
    ];
  }),
  filterGroups: relationScope.filterGroups.map((filterGroup) => ({
    id: filterGroup.id,
    logicalOperator: filterGroup.logicalOperator,
    parentFilterGroupId: filterGroup.parentFilterGroupId ?? null,
  })),
  sorts: relationScope.sorts.flatMap((sort) => {
    const fieldName = toFieldName(sort.fieldMetadataId);

    if (!isDefined(fieldName)) {
      return [];
    }

    return [
      {
        fieldName,
        direction: sort.direction,
        subFieldName: sort.subFieldName ?? null,
        relationTargetFieldName: toFieldName(
          sort.relationTargetFieldMetadataId,
        ),
      },
    ];
  }),
  limit: relationScope.limit ?? null,
  aggregateOperation: relationScope.aggregateOperation ?? null,
});

const buildViewOutput = ({
  snapshot,
  flatFieldMetadataMaps,
}: {
  snapshot: WidgetViewSnapshot;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): PageLayoutWidgetToolViewOutput => {
  const { flatView, flatObjectMetadata } = snapshot;
  const toFieldName = (fieldMetadataId: string | null | undefined) =>
    findFieldName({ fieldMetadataId, flatFieldMetadataMaps });

  const anchorFilters = snapshot.viewFilters.filter(isCurrentRecordViewFilter);
  const userFilters = sortByPositionInViewFilterGroup(
    snapshot.viewFilters.filter(
      (viewFilter) => !isCurrentRecordViewFilter(viewFilter),
    ),
  );

  return {
    objectName: flatObjectMetadata.nameSingular,
    layout: getViewLayoutFromViewType(flatView.type),
    mainGroupByFieldName: toFieldName(flatView.mainGroupByFieldMetadataId),
    shouldHideEmptyGroups: flatView.shouldHideEmptyGroups,
    calendarFieldName: toFieldName(flatView.calendarFieldMetadataId),
    calendarEndFieldName: toFieldName(flatView.calendarEndFieldMetadataId),
    calendarLayout: flatView.calendarLayout,
    kanbanAggregateOperation: flatView.kanbanAggregateOperation,
    kanbanAggregateOperationFieldName: toFieldName(
      flatView.kanbanAggregateOperationFieldMetadataId,
    ),
    kanbanColumnWidth: flatView.kanbanColumnWidth,
    isScopedToCurrentRecord: isNonEmptyArray(anchorFilters),
    fields: snapshot.activeViewFields.flatMap((viewField) => {
      const storedFlatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: viewField.fieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      });

      if (!isDefined(storedFlatFieldMetadata)) {
        return [];
      }

      const flatFieldMetadata = resolveEffectiveFlatEntity({
        metadataName: 'fieldMetadata',
        flatEntity: storedFlatFieldMetadata,
      });

      if (!flatFieldMetadata.isActive) {
        return [];
      }

      return [
        {
          fieldName: flatFieldMetadata.name,
          label: viewField.label ?? flatFieldMetadata.label,
          isVisible: viewField.isVisible,
          size: viewField.size,
          aggregateOperation: viewField.aggregateOperation,
          relationTargetFieldName: toFieldName(
            viewField.relationTargetFieldMetadataId,
          ),
          relationScope: isDefined(viewField.relationScope)
            ? buildColumnRelationScopeOutput({
                relationScope: viewField.relationScope,
                toFieldName,
              })
            : null,
          ...(!viewField.isCanonical && { extraColumnId: viewField.id }),
        },
      ];
    }),
    filters: userFilters.flatMap((viewFilter) => {
      const fieldName = toFieldName(viewFilter.fieldMetadataId);

      if (!isDefined(fieldName)) {
        return [];
      }

      return [
        {
          id: viewFilter.id,
          fieldName,
          operand: viewFilter.operand,
          value: viewFilter.value,
          subFieldName: viewFilter.subFieldName,
          relationTargetFieldName: toFieldName(
            viewFilter.relationTargetFieldMetadataId,
          ),
          filterGroupId: viewFilter.viewFilterGroupId,
        },
      ];
    }),
    filterGroups: sortByPositionInViewFilterGroup(
      snapshot.viewFilterGroups,
    ).map((viewFilterGroup) => ({
      id: viewFilterGroup.id,
      logicalOperator: viewFilterGroup.logicalOperator,
      parentFilterGroupId: viewFilterGroup.parentViewFilterGroupId ?? null,
    })),
    sorts: snapshot.viewSorts.flatMap((viewSort) => {
      const fieldName = toFieldName(viewSort.fieldMetadataId);

      if (!isDefined(fieldName)) {
        return [];
      }

      return [
        {
          fieldName,
          direction: viewSort.direction,
          subFieldName: viewSort.subFieldName ?? null,
          relationTargetFieldName: toFieldName(
            viewSort.relationTargetFieldMetadataId,
          ),
        },
      ];
    }),
  };
};

export const buildPageLayoutWidgetToolOutput = (
  context: PageLayoutWidgetViewToolContext,
): PageLayoutWidgetToolOutput => {
  const { flatWidget, widgetViewState, flatEntityMaps } = context;
  const isViewWidget =
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    ) ||
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.RECORD_TABLE,
    );

  return {
    widget: buildWidgetOutput(context),
    view:
      widgetViewState?.status === 'VISIBLE'
        ? buildViewOutput({
            snapshot: widgetViewState.snapshot,
            flatFieldMetadataMaps: flatEntityMaps.flatFieldMetadataMaps,
          })
        : null,
    viewUnavailableReason:
      widgetViewState?.status === 'VISIBLE' || !isViewWidget
        ? null
        : `Widget "${flatWidget.title}" has no embedded view yet, or its view cannot be read.`,
  };
};
