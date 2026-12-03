import { msg } from '@lingui/core/macro';
import { Injectable } from '@nestjs/common';
import { WIDGET_TYPE_TO_RELATION_FIELD_NAME } from 'twenty-shared/constants';
import {
  FieldMetadataType,
  PageLayoutType,
  type PageLayoutWidgetPosition,
  WidgetType,
} from 'twenty-shared/types';
import {
  getFieldWidgetDisplayModeConfig,
  isRecordTableWidgetViewType,
  isDefined,
  isFrontComponentAvailableInWidgetPicker,
} from 'twenty-shared/utils';

import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { isFlatFieldMetadataOfType } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-flat-field-metadata-of-type.util';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';
import { findActiveFlatFieldMetadataById } from 'src/engine/metadata-modules/page-layout-widget/utils/find-active-flat-field-metadata-by-id.util';
import { getPageLayoutWidgetLayoutAndView } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout-and-view.util';
import { getPageLayoutWidgetInlineEditingSetting } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-inline-editing-setting.util';
import { isWidgetCurrentRecordFilter } from 'src/engine/metadata-modules/page-layout/tools/utils/is-widget-current-record-filter.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type FieldConfigurationDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/field-configuration.dto';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { buildFieldByObjectIdAndNameKey } from 'src/engine/metadata-modules/flat-field-metadata/utils/build-field-by-object-id-and-name-key.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatPageLayoutTabByIdOrThrow } from 'src/engine/metadata-modules/flat-page-layout-tab/utils/find-flat-page-layout-tab-by-id-or-throw.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { PageLayoutWidgetService } from 'src/engine/metadata-modules/page-layout-widget/services/page-layout-widget.service';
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

const buildInvalidDisplaySettingsException = (message: string) =>
  new PageLayoutWidgetException(
    message,
    PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
  );

@Injectable()
export class PageLayoutToolService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly pageLayoutService: PageLayoutService,
    private readonly widgetService: PageLayoutWidgetService,
    private readonly pageLayoutTabService: PageLayoutTabService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async findActiveWidgetWithPageLayout({
    widgetId,
    workspaceId,
  }: {
    widgetId: string;
    workspaceId: string;
  }) {
    const widget = await this.widgetService.findByIdOrThrow({
      id: widgetId,
      workspaceId,
    });
    const { flatPageLayoutTabMaps, flatPageLayoutMaps, flatViewMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutTabMaps',
            'flatPageLayoutMaps',
            'flatViewMaps',
          ],
        },
      );
    const tab = findFlatPageLayoutTabByIdOrThrow({
      id: widget.pageLayoutTabId,
      flatPageLayoutTabMaps,
    });
    const pageLayout = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: tab.pageLayoutId,
      flatEntityMaps: flatPageLayoutMaps,
    });
    if (
      !widget.isActive ||
      !resolveEffectiveFlatEntityProperty({
        metadataName: 'pageLayoutTab',
        flatEntity: tab,
        property: 'isActive',
      }) ||
      !isDefined(pageLayout) ||
      isDefined(pageLayout.deletedAt)
    ) {
      return null;
    }

    return { widget, pageLayout, flatViewMaps };
  }

  async getWidgetDisplayConfigurationOrThrow({
    widgetId,
    workspaceId,
    fieldDisplayMode,
    isUIEditable,
  }: {
    widgetId: string;
    workspaceId: string;
    fieldDisplayMode?: FieldDisplayMode;
    isUIEditable?: boolean;
  }): Promise<AllPageLayoutWidgetConfiguration> {
    const activeWidget = await this.findActiveWidgetWithPageLayout({
      widgetId,
      workspaceId,
    });
    if (!isDefined(activeWidget)) {
      throw new PageLayoutWidgetException(
        'Page layout widget not found.',
        PageLayoutWidgetExceptionCode.PAGE_LAYOUT_WIDGET_NOT_FOUND,
      );
    }
    const {
      widget: { configuration },
      flatViewMaps,
      pageLayout,
    } = activeWidget;
    if (
      isDefined(fieldDisplayMode) &&
      configuration.configurationType !== WidgetConfigurationType.FIELD
    ) {
      throw buildInvalidDisplaySettingsException(
        'fieldDisplayMode applies only to field widgets.',
      );
    }
    const nextConfiguration = {
      ...configuration,
      ...(isDefined(fieldDisplayMode) && { fieldDisplayMode }),
      ...(isDefined(isUIEditable) && { isUIEditable }),
    };
    const { view } = getPageLayoutWidgetLayoutAndView({
      configuration: nextConfiguration,
      flatViewMaps,
    });

    if (
      isDefined(isUIEditable) &&
      !isDefined(
        getPageLayoutWidgetInlineEditingSetting({
          configuration: nextConfiguration,
          view,
          pageLayoutType: pageLayout.type,
        }),
      )
    ) {
      throw buildInvalidDisplaySettingsException(
        'Allow editing applies to Table and Kanban layouts.',
      );
    }

    if (
      isDefined(fieldDisplayMode) &&
      configuration.configurationType === WidgetConfigurationType.FIELD
    ) {
      await this.assertFieldDisplayModeAllowedOrThrow({
        fieldConfiguration: configuration,
        fieldDisplayMode,
        view,
        workspaceId,
      });
    }
    return nextConfiguration;
  }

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

  private async assertFieldDisplayModeAllowedOrThrow({
    fieldConfiguration,
    fieldDisplayMode,
    view,
    workspaceId,
  }: {
    fieldConfiguration: Pick<
      FieldConfigurationDTO,
      'fieldMetadataId' | 'fieldDisplayMode' | 'nestedRelationFieldMetadataId'
    >;
    fieldDisplayMode: FieldDisplayMode;
    view: FlatView | null;
    workspaceId: string;
  }): Promise<void> {
    const isNestedRelation = isDefined(
      fieldConfiguration.nestedRelationFieldMetadataId,
    );
    const isRestoringTable =
      fieldDisplayMode === FieldDisplayMode.TABLE &&
      fieldConfiguration.fieldDisplayMode !== FieldDisplayMode.TABLE;

    if (isNestedRelation && isRestoringTable) {
      throw buildInvalidDisplaySettingsException(
        'Choose the nested relation in Edit Layout to restore its table view.',
      );
    }
    if (isNestedRelation) {
      return;
    }
    const { flatFieldMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatFieldMetadataMaps'],
        },
      );
    const field = findActiveFlatFieldMetadataById(
      fieldConfiguration.fieldMetadataId,
      flatFieldMetadataMaps,
    );
    if (!isDefined(field)) {
      throw buildInvalidDisplaySettingsException(
        'The field shown by this widget is unavailable.',
      );
    }
    const relationSettings = isFlatFieldMetadataOfType(
      field,
      FieldMetadataType.RELATION,
    )
      ? field.settings
      : undefined;
    const availableModes = getFieldWidgetDisplayModeConfig({
      fieldType: field.type,
      relationType: relationSettings?.relationType,
    }).availableDisplayModes;
    if (!availableModes.includes(fieldDisplayMode)) {
      throw buildInvalidDisplaySettingsException(
        `Field "${field.name}" supports these display modes: ${availableModes.join(', ')}.`,
      );
    }

    if (fieldDisplayMode !== FieldDisplayMode.TABLE) {
      return;
    }
    if (!isDefined(view)) {
      throw buildInvalidDisplaySettingsException(
        'Choose a Table layout in Edit Layout first to create a related-records view.',
      );
    }
    if (!isRestoringTable) {
      return;
    }
    const inverseFieldMetadataId = field.relationTargetFieldMetadataId;
    const { flatViewFilterMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatViewFilterMaps'],
        },
      );
    const filters = findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: view.viewFilterIds,
      flatEntityMaps: flatViewFilterMaps,
    });
    const junctionTarget = findActiveFlatFieldMetadataById(
      relationSettings?.junctionTargetFieldId,
      flatFieldMetadataMaps,
    );
    if (
      !isRecordTableWidgetViewType(view.type) ||
      junctionTarget?.type === FieldMetadataType.MORPH_RELATION ||
      !isDefined(inverseFieldMetadataId) ||
      !filters.some((filter) =>
        isWidgetCurrentRecordFilter({ filter, inverseFieldMetadataId }),
      )
    ) {
      throw buildInvalidDisplaySettingsException(
        'Choose a Table layout in Edit Layout to create a view scoped to the current record.',
      );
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
