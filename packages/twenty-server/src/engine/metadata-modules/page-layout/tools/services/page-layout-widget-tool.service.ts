import { Injectable } from '@nestjs/common';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined, isRecordTableWidgetViewType } from 'twenty-shared/utils';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { PageLayoutWidgetService } from 'src/engine/metadata-modules/page-layout-widget/services/page-layout-widget.service';
import { type PageLayoutWidgetDetails } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-details.type';
import { findActiveWidgetViewVisibleToCaller } from 'src/engine/metadata-modules/page-layout/tools/utils/find-active-widget-view-visible-to-caller.util';
import { getFieldWidgetDisplayModeOptions } from 'src/engine/metadata-modules/page-layout/tools/utils/get-field-widget-display-mode-options.util';
import { getPageLayoutWidgetLayout } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout.util';
import { getPageLayoutWidgetVisibility } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-visibility.util';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';

@Injectable()
export class PageLayoutWidgetToolService {
  constructor(
    private readonly widgetService: PageLayoutWidgetService,
    private readonly tabService: PageLayoutTabService,
    private readonly viewService: ViewService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly featureFlagService: FeatureFlagService,
  ) {}

  async getWidgetDetails({
    workspaceId,
    widgetId,
    includeStoredView = false,
  }: {
    workspaceId: string;
    widgetId: string;
    includeStoredView?: boolean;
  }): Promise<PageLayoutWidgetDetails> {
    const widget = await this.widgetService.findByIdOrThrow({
      id: widgetId,
      workspaceId,
    });
    const tab = await this.tabService.findByIdOrThrow({
      id: widget.pageLayoutTabId,
      workspaceId,
    });
    if (!widget.isActive || !tab.isActive) {
      throw new PageLayoutWidgetException(
        `Widget ${widgetId} is inactive or belongs to an inactive tab.`,
        PageLayoutWidgetExceptionCode.PAGE_LAYOUT_WIDGET_NOT_FOUND,
      );
    }

    const {
      flatPageLayoutMaps,
      flatViewMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatRoleMaps,
    } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutMaps',
            'flatViewMaps',
            'flatObjectMetadataMaps',
            'flatFieldMetadataMaps',
            'flatRoleMaps',
          ],
        },
      );
    const pageLayout = findFlatEntityByIdInFlatEntityMaps({
      flatEntityMaps: flatPageLayoutMaps,
      flatEntityId: tab.pageLayoutId,
    });
    if (!isDefined(pageLayout) || isDefined(pageLayout.deletedAt)) {
      throw new PageLayoutWidgetException(
        'Widget has no page layout.',
        PageLayoutWidgetExceptionCode.PAGE_LAYOUT_WIDGET_NOT_FOUND,
      );
    }

    const { configuration } = widget;
    const storedView = findActiveWidgetViewVisibleToCaller({
      configuration,
      flatViewMaps,
    });
    const isField =
      configuration.configurationType === WidgetConfigurationType.FIELD;
    const showsView =
      configuration.configurationType ===
        WidgetConfigurationType.RECORD_TABLE ||
      (isField && configuration.fieldDisplayMode === FieldDisplayMode.TABLE);
    const objectMetadata = isDefined(storedView)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityMaps: flatObjectMetadataMaps,
          flatEntityId: storedView.objectMetadataId,
        })
      : undefined;
    let view: PageLayoutWidgetDetails['view'] = null;
    let viewUnavailableReason: string | null = null;
    if (
      (showsView || includeStoredView) &&
      isDefined(storedView) &&
      isDefined(objectMetadata) &&
      isRecordTableWidgetViewType(storedView.type)
    ) {
      const [viewWithRelations] =
        await this.viewService.findManyWithRelationsFromCache(
          [storedView],
          workspaceId,
        );
      view = { ...viewWithRelations, objectMetadata };
    }
    if (showsView && !isDefined(view)) {
      viewUnavailableReason =
        isDefined(storedView) && !isRecordTableWidgetViewType(storedView.type)
          ? `This widget uses regular view "${storedView.name}" (id ${storedView.id}). Use the view tools to edit it.`
          : 'No readable embedded view. Choose a data source in Edit Layout.';
    } else if (
      isField &&
      !showsView &&
      (isDefined(configuration.nestedRelationFieldMetadataId) ||
        getFieldWidgetDisplayModeOptions({
          fieldMetadataId: configuration.fieldMetadataId,
          flatFieldMetadataMaps,
        })?.availableDisplayModes.includes(FieldDisplayMode.TABLE))
    ) {
      viewUnavailableReason = `The widget is in ${configuration.fieldDisplayMode} mode. View settings apply in TABLE mode.`;
    }

    const pageObject = isDefined(pageLayout.objectMetadataId)
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: pageLayout.objectMetadataId,
          flatEntityMaps: flatObjectMetadataMaps,
        })
      : undefined;
    return {
      widget,
      pageLayout: {
        id: pageLayout.id,
        type: pageLayout.type,
        objectName: pageObject?.nameSingular,
      },
      layout: getPageLayoutWidgetLayout({
        configuration,
        viewType: storedView?.type,
      }),
      view,
      viewUnavailableReason,
      flatFieldMetadataMaps,
      flatObjectMetadataMaps,
      visibility: getPageLayoutWidgetVisibility({
        flatWidget: widget,
        flatRoleMaps,
        isWidgetConditionalAvailabilityEnabled:
          await this.featureFlagService.isFeatureEnabled(
            FeatureFlagKey.IS_WIDGET_CONDITIONAL_AVAILABILITY_ENABLED,
            workspaceId,
          ),
      }),
    };
  }
}
