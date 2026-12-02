import { msg } from '@lingui/core/macro';
import { Injectable } from '@nestjs/common';
import { WIDGET_TYPE_TO_RELATION_FIELD_NAME } from 'twenty-shared/constants';
import {
  PageLayoutType,
  type PageLayoutWidgetPosition,
  WidgetType,
} from 'twenty-shared/types';
import {
  isDefined,
  isFrontComponentAvailableInWidgetPicker,
} from 'twenty-shared/utils';

import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { buildFieldByObjectIdAndNameKey } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-by-object-id-and-name-key.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { type PageLayoutIdentifierMaps } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-identifier-maps.type';
import { type PageLayoutToolContext } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-tool-dependencies.type';
import { type WidgetConfigurationInput } from 'src/engine/metadata-modules/page-layout/tools/types/widget-configuration-input.type';

@Injectable()
export class PageLayoutToolService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly pageLayoutService: PageLayoutService,
    private readonly pageLayoutTabService: PageLayoutTabService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async computePageLayoutIdentifierMaps({
    workspaceId,
  }: Pick<
    PageLayoutToolContext,
    'workspaceId'
  >): Promise<PageLayoutIdentifierMaps> {
    return this.workspaceCacheService.getOrRecompute(workspaceId, [
      'objectIdByName',
      'fieldIdByObjectIdAndName',
    ]);
  }

  async assertWidgetAvailableOnPageLayoutOrThrow({
    configuration,
    pageLayoutTabId,
    position,
    context,
  }: {
    configuration: WidgetConfigurationInput | undefined;
    pageLayoutTabId: string;
    position?: PageLayoutWidgetPosition;
    context: Pick<
      PageLayoutToolContext,
      'workspaceId' | 'callingApplication' | 'workspaceCustomApplicationId'
    >;
  }): Promise<void> {
    if (!isDefined(configuration)) {
      return;
    }

    switch (configuration.configurationType) {
      case WidgetConfigurationType.FRONT_COMPONENT:
        return this.assertFrontComponentWidgetAvailableOnPageLayoutOrThrow({
          configuration,
          pageLayoutTabId,
          position,
          context,
        });
      case WidgetConfigurationType.TASKS:
        return this.assertRecordPageHasWidgetRelationFieldOrThrow({
          widgetType: WidgetType.TASKS,
          pageLayoutTabId,
          position,
          workspaceId: context.workspaceId,
        });
      default:
        return;
    }
  }

  private async findActivePageLayoutForTabOrThrow({
    pageLayoutTabId,
    position,
    workspaceId,
  }: {
    pageLayoutTabId: string;
    position?: PageLayoutWidgetPosition;
    workspaceId: string;
  }) {
    const tab = await this.pageLayoutTabService.findByIdOrThrow({
      id: pageLayoutTabId,
      workspaceId,
    });

    if (
      !tab.isActive ||
      (isDefined(position) && position.layoutMode !== tab.layoutMode)
    ) {
      throw new PageLayoutWidgetException(
        'Choose an active tab and a widget position matching its layout mode',
        PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        {
          userFriendlyMessage: msg`Choose an active tab and a widget position matching its layout mode.`,
        },
      );
    }

    return this.pageLayoutService.findByIdOrThrow({
      id: tab.pageLayoutId,
      workspaceId,
    });
  }

  private async assertRecordPageHasWidgetRelationFieldOrThrow({
    widgetType,
    pageLayoutTabId,
    position,
    workspaceId,
  }: {
    widgetType: WidgetType;
    pageLayoutTabId: string;
    position?: PageLayoutWidgetPosition;
    workspaceId: string;
  }): Promise<void> {
    const pageLayout = await this.findActivePageLayoutForTabOrThrow({
      pageLayoutTabId,
      position,
      workspaceId,
    });

    const relationFieldName = WIDGET_TYPE_TO_RELATION_FIELD_NAME[widgetType];

    const { fieldIdByObjectIdAndName } =
      await this.computePageLayoutIdentifierMaps({ workspaceId });

    const hasRelationField =
      pageLayout.type === PageLayoutType.RECORD_PAGE &&
      isDefined(pageLayout.objectMetadataId) &&
      isDefined(relationFieldName) &&
      fieldIdByObjectIdAndName.has(
        buildFieldByObjectIdAndNameKey(
          pageLayout.objectMetadataId,
          relationFieldName,
        ),
      );

    if (!hasRelationField) {
      throw new PageLayoutWidgetException(
        `${widgetType} widgets only go on record pages of objects with a ${relationFieldName} relation`,
        PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        {
          userFriendlyMessage: msg`This widget can only be added to record pages of objects it applies to.`,
        },
      );
    }
  }

  private async assertFrontComponentWidgetAvailableOnPageLayoutOrThrow({
    configuration,
    pageLayoutTabId,
    position,
    context,
  }: {
    configuration: Extract<
      WidgetConfigurationInput,
      { configurationType: WidgetConfigurationType.FRONT_COMPONENT }
    >;
    pageLayoutTabId: string;
    position?: PageLayoutWidgetPosition;
    context: Pick<
      PageLayoutToolContext,
      'workspaceId' | 'callingApplication' | 'workspaceCustomApplicationId'
    >;
  }): Promise<void> {
    const pageLayout = await this.findActivePageLayoutForTabOrThrow({
      pageLayoutTabId,
      position,
      workspaceId: context.workspaceId,
    });

    const { flatFrontComponentMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId: context.workspaceId,
          flatMapsKeys: ['flatFrontComponentMaps'],
        },
      );
    const frontComponent = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: configuration.frontComponentId,
      flatEntityMaps: flatFrontComponentMaps,
    });

    if (
      !isDefined(frontComponent) ||
      !canCallerReachApplication({
        applicationId: frontComponent.applicationId,
        callingApplication: context.callingApplication,
        workspaceCustomApplicationId: context.workspaceCustomApplicationId,
        operation: 'read',
      })
    ) {
      throw new PageLayoutWidgetException(
        `Frontend component "${configuration.frontComponentId}" does not exist`,
        PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        { userFriendlyMessage: msg`Frontend component not found.` },
      );
    }

    const isAvailable = isFrontComponentAvailableInWidgetPicker({
      frontComponent,
      pageLayoutType: pageLayout.type,
      objectMetadataId: pageLayout.objectMetadataId,
    });

    if (!isAvailable) {
      throw new PageLayoutWidgetException(
        `Frontend component "${frontComponent.name}" is not available on this page layout`,
        PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        {
          userFriendlyMessage: msg`This frontend component is not available on this page layout.`,
        },
      );
    }
  }
}
