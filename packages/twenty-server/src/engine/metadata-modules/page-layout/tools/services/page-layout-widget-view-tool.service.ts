import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { isFlatPageLayoutWidgetConfigurationOfType } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/is-flat-page-layout-widget-configuration-of-type.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { PAGE_LAYOUT_WIDGET_VIEW_TOOL_MAPS_KEYS } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-widget-view-tool-maps-keys.constant';
import {
  type PageLayoutWidgetViewToolContext,
  type WidgetViewState,
} from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { type PageLayoutWidgetViewToolMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-maps.type';
import { type WidgetViewSnapshot } from 'src/engine/metadata-modules/page-layout/tools/types/widget-view-snapshot.type';
import { getWidgetViewUnavailableReason } from 'src/engine/metadata-modules/page-layout/tools/utils/get-widget-view-unavailable-reason.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { RECORD_TABLE_WIDGET_VIEW_TYPES } from 'src/engine/metadata-modules/view/constants/record-table-widget-view-types.constant';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { isViewVisibleToCaller } from 'src/engine/metadata-modules/view/utils/is-view-visible-to-caller.util';

const getEmbeddedViewId = (
  flatWidget: FlatPageLayoutWidget,
): string | undefined => {
  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.RECORD_TABLE,
    )
  ) {
    const { viewId } = flatWidget.configuration;

    return isNonEmptyString(viewId) ? viewId : undefined;
  }

  if (
    isFlatPageLayoutWidgetConfigurationOfType(
      flatWidget,
      WidgetConfigurationType.FIELD,
    ) &&
    flatWidget.configuration.fieldDisplayMode === FieldDisplayMode.TABLE
  ) {
    const { viewId } = flatWidget.configuration;

    return isNonEmptyString(viewId) ? viewId : undefined;
  }

  return undefined;
};

@Injectable()
export class PageLayoutWidgetViewToolService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async loadContextOrThrow({
    workspaceId,
    widgetId,
  }: {
    workspaceId: string;
    widgetId: string;
  }): Promise<PageLayoutWidgetViewToolContext> {
    const flatEntityMaps =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [...PAGE_LAYOUT_WIDGET_VIEW_TOOL_MAPS_KEYS],
        },
      );

    const storedFlatWidget = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: widgetId,
      flatEntityMaps: flatEntityMaps.flatPageLayoutWidgetMaps,
    });

    const flatWidget = isDefined(storedFlatWidget)
      ? resolveEffectiveFlatEntity({
          metadataName: 'pageLayoutWidget',
          flatEntity: storedFlatWidget,
        })
      : undefined;

    if (
      !isDefined(flatWidget) ||
      isDefined(flatWidget.deletedAt) ||
      !flatWidget.isActive
    ) {
      throw new ViewException(
        `Widget ${widgetId} not found. Find widget ids with list_record_page_layouts (record pages) or get_dashboard (dashboards).`,
        ViewExceptionCode.VIEW_WIDGET_NOT_FOUND,
      );
    }

    const flatTab = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: flatWidget.pageLayoutTabId,
      flatEntityMaps: flatEntityMaps.flatPageLayoutTabMaps,
    });

    const flatPageLayout = isDefined(flatTab)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: flatTab.pageLayoutId,
          flatEntityMaps: flatEntityMaps.flatPageLayoutMaps,
        })
      : undefined;

    if (!isDefined(flatPageLayout)) {
      throw new ViewException(
        `Widget ${widgetId} is not attached to a page layout.`,
        ViewExceptionCode.VIEW_WIDGET_NOT_FOUND,
      );
    }

    const embeddedViewId = getEmbeddedViewId(flatWidget);

    const storedPageFlatObjectMetadata = isDefined(
      flatPageLayout.objectMetadataId,
    )
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: flatPageLayout.objectMetadataId,
          flatEntityMaps: flatEntityMaps.flatObjectMetadataMaps,
        })
      : undefined;

    return {
      flatWidget,
      pageLayout: {
        id: flatPageLayout.id,
        type: flatPageLayout.type,
        flatObjectMetadata: isDefined(storedPageFlatObjectMetadata)
          ? resolveEffectiveFlatEntity({
              metadataName: 'objectMetadata',
              flatEntity: storedPageFlatObjectMetadata,
            })
          : undefined,
      },
      widgetViewState: isDefined(embeddedViewId)
        ? this.computeWidgetViewState({
            viewId: embeddedViewId,
            flatEntityMaps,
          })
        : undefined,
      flatEntityMaps,
    };
  }

  findEditableWidgetViewOrThrow(
    context: PageLayoutWidgetViewToolContext,
  ): WidgetViewSnapshot {
    if (context.widgetViewState?.status === 'VISIBLE') {
      return context.widgetViewState.snapshot;
    }

    const isWidgetViewNotFound =
      context.widgetViewState?.status === 'PRIVATE' ||
      context.widgetViewState?.status === 'MISSING';

    throw new ViewException(
      getWidgetViewUnavailableReason(context),
      isWidgetViewNotFound
        ? ViewExceptionCode.VIEW_NOT_FOUND
        : ViewExceptionCode.INVALID_VIEW_DATA,
    );
  }

  private computeWidgetViewState({
    viewId,
    flatEntityMaps,
  }: {
    viewId: string;
    flatEntityMaps: Pick<
      PageLayoutWidgetViewToolMaps,
      | 'flatViewMaps'
      | 'flatObjectMetadataMaps'
      | 'flatViewFieldMaps'
      | 'flatViewFilterMaps'
      | 'flatViewFilterGroupMaps'
      | 'flatViewSortMaps'
    >;
  }): WidgetViewState {
    const storedFlatView = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: viewId,
      flatEntityMaps: flatEntityMaps.flatViewMaps,
    });

    if (!isDefined(storedFlatView)) {
      return { status: 'MISSING' };
    }

    const flatView = resolveEffectiveFlatEntity({
      metadataName: 'view',
      flatEntity: storedFlatView,
    });

    if (!flatView.isActive) {
      return { status: 'MISSING' };
    }

    if (!isViewVisibleToCaller({ view: storedFlatView })) {
      return { status: 'PRIVATE' };
    }

    if (!RECORD_TABLE_WIDGET_VIEW_TYPES.includes(flatView.type)) {
      return { status: 'NOT_WIDGET_VIEW', flatView };
    }

    const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: flatView.objectMetadataId,
      flatEntityMaps: flatEntityMaps.flatObjectMetadataMaps,
    });

    if (!isDefined(flatObjectMetadata)) {
      return { status: 'MISSING' };
    }

    return {
      status: 'VISIBLE',
      snapshot: this.buildWidgetViewSnapshot({
        flatView,
        flatObjectMetadata,
        flatEntityMaps,
      }),
    };
  }

  private buildWidgetViewSnapshot({
    flatView,
    flatObjectMetadata,
    flatEntityMaps,
  }: {
    flatView: FlatView;
    flatObjectMetadata: WidgetViewSnapshot['flatObjectMetadata'];
    flatEntityMaps: Pick<
      PageLayoutWidgetViewToolMaps,
      | 'flatViewFieldMaps'
      | 'flatViewFilterMaps'
      | 'flatViewFilterGroupMaps'
      | 'flatViewSortMaps'
    >;
  }): WidgetViewSnapshot {
    const viewFields = findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: flatView.viewFieldIds,
      flatEntityMaps: flatEntityMaps.flatViewFieldMaps,
    })
      .map((viewField) =>
        resolveEffectiveFlatEntity({
          metadataName: 'viewField',
          flatEntity: viewField,
        }),
      )
      .sort(
        (viewFieldA, viewFieldB) => viewFieldA.position - viewFieldB.position,
      );

    return {
      flatView,
      flatObjectMetadata,
      activeViewFields: viewFields.filter((viewField) => viewField.isActive),
      inactiveViewFields: viewFields.filter((viewField) => !viewField.isActive),
      viewFilters: findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: flatView.viewFilterIds,
        flatEntityMaps: flatEntityMaps.flatViewFilterMaps,
      }),
      viewFilterGroups: findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: flatView.viewFilterGroupIds,
        flatEntityMaps: flatEntityMaps.flatViewFilterGroupMaps,
      }),
      viewSorts: findManyFlatEntityByIdInFlatEntityMaps({
        flatEntityIds: flatView.viewSortIds,
        flatEntityMaps: flatEntityMaps.flatViewSortMaps,
      }),
    };
  }
}
