import { Injectable } from '@nestjs/common';

import { t } from '@lingui/core/macro';
import {
  PageLayoutTabLayoutMode,
  type PageLayoutWidgetPosition,
  ViewType,
} from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type ApplicationCallerOperation } from 'src/engine/core-modules/application/types/application-caller-operation.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { transformRichTextValue } from 'src/engine/core-modules/record-transformer/utils/transform-rich-text.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-to-create-delete-update.type';
import { findFlatEntityByIdInFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps-or-throw.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { FlatPageLayoutWidgetMaps } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget-maps.type';
import { FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { fromCreatePageLayoutWidgetInputToFlatPageLayoutWidgetToCreate } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/from-create-page-layout-widget-input-to-flat-page-layout-widget-to-create.util';
import { fromDestroyPageLayoutWidgetInputToFlatPageLayoutWidgetOrThrow } from 'src/engine/metadata-modules/flat-page-layout-widget/utils/from-destroy-page-layout-widget-input-to-flat-page-layout-widget-or-throw.util';
import {
  fromUpdatePageLayoutWidgetInputToFlatPageLayoutWidgetToUpdateOrThrow,
  type UpdatePageLayoutWidgetInputWithId,
} from 'src/engine/metadata-modules/flat-page-layout-widget/utils/from-update-page-layout-widget-input-to-flat-page-layout-widget-to-update-or-throw.util';
import { CreatePageLayoutWidgetInput } from 'src/engine/metadata-modules/page-layout-widget/dtos/inputs/create-page-layout-widget.input';
import { UpdatePageLayoutWidgetInput } from 'src/engine/metadata-modules/page-layout-widget/dtos/inputs/update-page-layout-widget.input';
import { type PageLayoutWidgetDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/page-layout-widget.dto';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
  PageLayoutWidgetExceptionMessageKey,
  generatePageLayoutWidgetExceptionMessage,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';
import { fromFlatPageLayoutWidgetToPageLayoutWidgetDto } from 'src/engine/metadata-modules/page-layout-widget/utils/from-flat-page-layout-widget-to-page-layout-widget-dto.util';
import { buildRelatedRecordsWidgetViewOrThrow } from 'src/engine/metadata-modules/page-layout-widget/utils/build-related-records-widget-view-or-throw.util';
import { getGridWidgetPlacementPositions } from 'src/engine/metadata-modules/page-layout-widget/utils/get-grid-widget-placement-positions.util';
import { getVerticalListWidgetInsertionPositions } from 'src/engine/metadata-modules/page-layout-widget/utils/get-vertical-list-widget-insertion-positions.util';
import { validateChartConfigurationFieldReferencesOrThrow } from 'src/engine/metadata-modules/page-layout-widget/utils/validate-chart-configuration-field-references.util';
import { validateFieldConfigurationOrThrow } from 'src/engine/metadata-modules/page-layout-widget/utils/validate-field-configuration.util';
import { validateRichTextWidgetBodyOrThrow } from 'src/engine/metadata-modules/page-layout-widget/utils/validate-rich-text-widget-body-or-throw.util';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { DashboardSyncService } from 'src/modules/dashboard-sync/services/dashboard-sync.service';

@Injectable()
export class PageLayoutWidgetService {
  constructor(
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceManyOrAllFlatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly applicationService: ApplicationService,
    private readonly dashboardSyncService: DashboardSyncService,
  ) {}

  async findWidgetApplication({
    applicationId,
    workspaceId,
    workspaceCustomApplicationId,
    callingApplication,
  }: {
    applicationId: string;
    workspaceId: string;
    workspaceCustomApplicationId: string;
    callingApplication: ApplicationCallerOperation['callingApplication'];
  }): Promise<
    Pick<FlatApplication, 'name' | 'grantedIframeMediaPermissions'> | undefined
  > {
    return this.applicationService.findReadableInstalledFlatApplication({
      applicationId,
      workspaceId,
      workspaceCustomApplicationId,
      callingApplication,
    });
  }

  private async getFlatPageLayoutWidgetMaps(
    workspaceId: string,
  ): Promise<FlatPageLayoutWidgetMaps> {
    const { flatPageLayoutWidgetMaps } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatPageLayoutWidgetMaps'],
        },
      );

    return flatPageLayoutWidgetMaps;
  }

  private async validateAndRunWidgetMigration({
    workspaceId,
    allFlatEntityOperationByMetadataName,
    authContext,
    errorMessage,
  }: {
    workspaceId: string;
    allFlatEntityOperationByMetadataName: AllFlatEntityOperationByMetadataName;
    authContext?: WorkspaceAuthContext;
    errorMessage: string;
  }): Promise<void> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          allFlatEntityOperationByMetadataName,
          workspaceId,
          isSystemBuild: false,
          authContext,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        errorMessage,
      );
    }
  }

  private enrichRichTextConfigurationBody(
    configuration: AllPageLayoutWidgetConfiguration,
  ): AllPageLayoutWidgetConfiguration {
    if (
      configuration.configurationType !==
      WidgetConfigurationType.STANDALONE_RICH_TEXT
    ) {
      return configuration;
    }

    if (!isPlainObject(configuration.body)) {
      return configuration;
    }

    validateRichTextWidgetBodyOrThrow(configuration.body);

    return {
      ...configuration,
      body: transformRichTextValue(configuration.body),
    };
  }

  private async validateConfigurationReferences({
    flatViewMaps,
    configuration,
    previousConfiguration,
    objectMetadataId,
    widgetTitle,
    workspaceId,
  }: {
    configuration: AllPageLayoutWidgetConfiguration;
    flatViewMaps: AllFlatEntityMaps['flatViewMaps'];
    previousConfiguration?: AllPageLayoutWidgetConfiguration | null;
    objectMetadataId?: string | null;
    widgetTitle?: string | null;
    workspaceId: string;
  }): Promise<void> {
    if (configuration.configurationType === WidgetConfigurationType.FIELDS) {
      if (
        !isDefined(configuration.viewId) ||
        (previousConfiguration?.configurationType ===
          WidgetConfigurationType.FIELDS &&
          previousConfiguration.viewId === configuration.viewId)
      ) {
        return;
      }

      const view = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: configuration.viewId,
        flatEntityMaps: flatViewMaps,
      });
      if (
        !isDefined(view) ||
        resolveEffectiveFlatEntityProperty({
          metadataName: 'view',
          flatEntity: view,
          property: 'type',
        }) !== ViewType.FIELDS_WIDGET
      ) {
        throw new PageLayoutWidgetException(
          t`Choose a shared Fields widget view on the record page object.`,
          PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
        );
      }
      return;
    }

    const {
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatObjectMetadataMaps,
    } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatFieldMetadataMaps',
            'flatFieldMetadataOptionMaps',
            'flatObjectMetadataMaps',
          ],
        },
      );

    validateChartConfigurationFieldReferencesOrThrow({
      widgetConfiguration: configuration,
      widgetObjectMetadataId: objectMetadataId,
      widgetTitle,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps,
      flatObjectMetadataMaps,
    });

    validateFieldConfigurationOrThrow({
      previousConfiguration,
      widgetConfiguration: configuration,
      widgetObjectMetadataId: objectMetadataId,
      widgetTitle,
      flatFieldMetadataMaps,
    });
  }

  async findByPageLayoutTabId({
    workspaceId,
    pageLayoutTabId,
  }: {
    workspaceId: string;
    pageLayoutTabId: string;
  }): Promise<PageLayoutWidgetDTO[]> {
    const flatPageLayoutWidgetMaps =
      await this.getFlatPageLayoutWidgetMaps(workspaceId);

    return this.getTabWidgets(pageLayoutTabId, flatPageLayoutWidgetMaps).sort(
      (widgetA, widgetB) =>
        widgetA.createdAt.getTime() - widgetB.createdAt.getTime() ||
        widgetA.id.localeCompare(widgetB.id),
    );
  }

  private getTabWidgets(
    pageLayoutTabId: string,
    flatPageLayoutWidgetMaps: FlatPageLayoutWidgetMaps,
  ): PageLayoutWidgetDTO[] {
    return Object.values(flatPageLayoutWidgetMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (widget) =>
          resolveEffectiveFlatEntityProperty({
            metadataName: 'pageLayoutWidget',
            flatEntity: widget,
            property: 'pageLayoutTabId',
          }) === pageLayoutTabId && !isDefined(widget.deletedAt),
      )
      .map(fromFlatPageLayoutWidgetToPageLayoutWidgetDto);
  }

  private getPositionsMakingRoomForWidget({
    tabWidgets,
    id,
    type,
    position,
  }: Pick<PageLayoutWidgetDTO, 'id' | 'type'> & {
    tabWidgets: PageLayoutWidgetDTO[];
    position: PageLayoutWidgetPosition;
  }): { id: string; position: PageLayoutWidgetPosition }[] {
    switch (position.layoutMode) {
      case PageLayoutTabLayoutMode.VERTICAL_LIST:
        return getVerticalListWidgetInsertionPositions({
          widgets: tabWidgets,
          widgetToInsert: { id, type, position },
        });
      case PageLayoutTabLayoutMode.GRID:
        return getGridWidgetPlacementPositions({
          widgets: tabWidgets,
          widgetToPlace: { id, position },
        });
      default:
        return [{ id, position }];
    }
  }

  async findByIdOrThrow({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<PageLayoutWidgetDTO> {
    const flatPageLayoutWidgetMaps =
      await this.getFlatPageLayoutWidgetMaps(workspaceId);

    const flatWidget = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatPageLayoutWidgetMaps,
    });

    if (!isDefined(flatWidget) || isDefined(flatWidget.deletedAt)) {
      throw new PageLayoutWidgetException(
        generatePageLayoutWidgetExceptionMessage(
          PageLayoutWidgetExceptionMessageKey.PAGE_LAYOUT_WIDGET_NOT_FOUND,
          id,
        ),
        PageLayoutWidgetExceptionCode.PAGE_LAYOUT_WIDGET_NOT_FOUND,
      );
    }

    return fromFlatPageLayoutWidgetToPageLayoutWidgetDto(flatWidget);
  }

  async create({
    input,
    workspaceId,
  }: {
    input: CreatePageLayoutWidgetInput;
    workspaceId: string;
  }): Promise<PageLayoutWidgetDTO> {
    const createInput = isDefined(input.configuration)
      ? {
          ...input,
          configuration: this.enrichRichTextConfigurationBody(
            input.configuration,
          ),
        }
      : input;

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    const {
      flatPageLayoutTabMaps,
      flatPageLayoutWidgetMaps,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatFrontComponentMaps,
      flatViewFieldGroupMaps,
      flatViewMaps,
    } =
      await this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutTabMaps',
            'flatPageLayoutWidgetMaps',
            'flatObjectMetadataMaps',
            'flatFieldMetadataMaps',
            'flatFrontComponentMaps',
            'flatViewFieldGroupMaps',
            'flatViewMaps',
          ],
        },
      );

    const flatPageLayoutWidgetToCreate =
      fromCreatePageLayoutWidgetInputToFlatPageLayoutWidgetToCreate({
        createPageLayoutWidgetInput: createInput,
        workspaceId,
        flatApplication: workspaceCustomFlatApplication,
        flatPageLayoutTabMaps,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
        flatFrontComponentMaps,
        flatViewFieldGroupMaps,
        flatViewMaps,
      });

    if (isDefined(createInput.configuration)) {
      await this.validateConfigurationReferences({
        flatViewMaps,
        configuration: createInput.configuration,
        objectMetadataId: createInput.objectMetadataId ?? null,
        widgetTitle: createInput.title,
        workspaceId,
      });
    }

    const widgetsToUpdate: FlatPageLayoutWidget[] = [];

    if (
      flatPageLayoutWidgetToCreate.position?.layoutMode ===
      PageLayoutTabLayoutMode.VERTICAL_LIST
    ) {
      const positions = getVerticalListWidgetInsertionPositions({
        widgets: this.getTabWidgets(
          createInput.pageLayoutTabId,
          flatPageLayoutWidgetMaps,
        ),
        widgetToInsert: {
          id: flatPageLayoutWidgetToCreate.id,
          type: flatPageLayoutWidgetToCreate.type,
          position: flatPageLayoutWidgetToCreate.position,
        },
      });

      for (const { id, position } of positions) {
        if (id === flatPageLayoutWidgetToCreate.id) {
          flatPageLayoutWidgetToCreate.position = position;
          continue;
        }

        widgetsToUpdate.push(
          fromUpdatePageLayoutWidgetInputToFlatPageLayoutWidgetToUpdateOrThrow({
            updatePageLayoutWidgetInput: { id, update: { position } },
            flatPageLayoutWidgetMaps,
            flatPageLayoutTabMaps,
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
            flatFrontComponentMaps,
            flatViewFieldGroupMaps,
            flatViewMaps,
            callerApplicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
            workspaceCustomApplicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
          }),
        );
      }
    }

    await this.validateAndRunWidgetMigration({
      workspaceId,
      allFlatEntityOperationByMetadataName: {
        pageLayoutWidget: {
          flatEntityToCreate: [flatPageLayoutWidgetToCreate],
          flatEntityToUpdate: widgetsToUpdate,
          flatEntityToDelete: [],
        },
      },
      errorMessage:
        'Multiple validation errors occurred while creating page layout widget',
    });

    const recomputedMaps = await this.getFlatPageLayoutWidgetMaps(workspaceId);

    const createdWidget = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: flatPageLayoutWidgetToCreate.id,
      flatEntityMaps: recomputedMaps,
    });

    await this.dashboardSyncService.updateLinkedDashboardsUpdatedAtByWidgetId({
      widgetId: flatPageLayoutWidgetToCreate.id,
      workspaceId,
      updatedAt: new Date(createdWidget.updatedAt),
    });

    return fromFlatPageLayoutWidgetToPageLayoutWidgetDto(createdWidget);
  }

  async update({
    id,
    workspaceId,
    updateData,
    shouldCreateRelatedRecordsView = false,
    shouldMakeRoomForWidget = false,
    authContext,
  }: {
    id: string;
    workspaceId: string;
    updateData: UpdatePageLayoutWidgetInput;
    shouldCreateRelatedRecordsView?: boolean;
    shouldMakeRoomForWidget?: boolean;
    authContext?: WorkspaceAuthContext;
  }): Promise<PageLayoutWidgetDTO> {
    const existingFlatPageLayoutWidgetMaps =
      await this.getFlatPageLayoutWidgetMaps(workspaceId);

    const existingWidget = this.getExistingWidgetOrThrow(
      id,
      existingFlatPageLayoutWidgetMaps,
    );

    const [
      {
        flatObjectMetadataMaps: existingFlatObjectMetadataMaps,
        flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
        flatFrontComponentMaps: existingFlatFrontComponentMaps,
        flatViewFieldGroupMaps: existingFlatViewFieldGroupMaps,
        flatViewMaps: existingFlatViewMaps,
        flatPageLayoutTabMaps: existingFlatPageLayoutTabMaps,
        flatFieldMetadataOptionMaps,
        flatViewFilterGroupMaps,
      },
      { workspaceCustomFlatApplication },
    ] = await Promise.all([
      this.workspaceManyOrAllFlatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatObjectMetadataMaps',
            'flatFieldMetadataMaps',
            'flatFrontComponentMaps',
            'flatViewFieldGroupMaps',
            'flatViewMaps',
            'flatPageLayoutTabMaps',
            'flatFieldMetadataOptionMaps',
            'flatViewFilterGroupMaps',
          ],
        },
      ),
      this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      ),
    ]);

    const relatedRecordsView =
      shouldCreateRelatedRecordsView &&
      updateData.configuration?.configurationType ===
        WidgetConfigurationType.FIELD
        ? buildRelatedRecordsWidgetViewOrThrow({
            configuration: updateData.configuration,
            flatApplication: workspaceCustomFlatApplication,
            flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
            flatFieldMetadataOptionMaps,
            flatObjectMetadataMaps: existingFlatObjectMetadataMaps,
            flatViewMaps: existingFlatViewMaps,
            flatViewFieldGroupMaps: existingFlatViewFieldGroupMaps,
            flatViewFilterGroupMaps,
          })
        : undefined;
    const configuration =
      relatedRecordsView?.configuration ?? updateData.configuration;

    const isConfigurationBeingUpdated = Object.prototype.hasOwnProperty.call(
      updateData,
      'configuration',
    );

    const processedUpdateData =
      isConfigurationBeingUpdated && isDefined(configuration)
        ? {
            ...updateData,
            configuration: this.enrichRichTextConfigurationBody(configuration),
          }
        : updateData;

    let widgetUpdates: UpdatePageLayoutWidgetInputWithId[] = [
      { id, update: processedUpdateData },
    ];

    if (shouldMakeRoomForWidget && isDefined(processedUpdateData.position)) {
      const currentWidget =
        fromFlatPageLayoutWidgetToPageLayoutWidgetDto(existingWidget);
      const positions = this.getPositionsMakingRoomForWidget({
        tabWidgets: this.getTabWidgets(
          processedUpdateData.pageLayoutTabId ?? currentWidget.pageLayoutTabId,
          existingFlatPageLayoutWidgetMaps,
        ),
        id,
        type: processedUpdateData.type ?? currentWidget.type,
        position: processedUpdateData.position,
      });

      widgetUpdates = positions.map(({ id: widgetId, position }) => ({
        id: widgetId,
        update:
          widgetId === id ? { ...processedUpdateData, position } : { position },
      }));
    }

    const widgetsToUpdate = widgetUpdates.map((updatePageLayoutWidgetInput) =>
      fromUpdatePageLayoutWidgetInputToFlatPageLayoutWidgetToUpdateOrThrow({
        updatePageLayoutWidgetInput,
        flatPageLayoutWidgetMaps: existingFlatPageLayoutWidgetMaps,
        flatObjectMetadataMaps: existingFlatObjectMetadataMaps,
        flatFieldMetadataMaps: existingFlatFieldMetadataMaps,
        flatFrontComponentMaps: existingFlatFrontComponentMaps,
        flatViewFieldGroupMaps: existingFlatViewFieldGroupMaps,
        flatViewMaps: relatedRecordsView?.flatViewMaps ?? existingFlatViewMaps,
        flatPageLayoutTabMaps: existingFlatPageLayoutTabMaps,
        callerApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
        workspaceCustomApplicationUniversalIdentifier:
          workspaceCustomFlatApplication.universalIdentifier,
      }),
    );

    const shouldValidateConfigurationFields =
      isConfigurationBeingUpdated ||
      Object.prototype.hasOwnProperty.call(updateData, 'objectMetadataId') ||
      Object.prototype.hasOwnProperty.call(updateData, 'type');

    if (shouldValidateConfigurationFields) {
      const isObjectMetadataIdBeingUpdated =
        Object.prototype.hasOwnProperty.call(updateData, 'objectMetadataId');
      const effectiveConfiguration = isConfigurationBeingUpdated
        ? processedUpdateData.configuration
        : existingWidget.configuration;
      const effectiveObjectMetadataId = isObjectMetadataIdBeingUpdated
        ? processedUpdateData.objectMetadataId
        : existingWidget.objectMetadataId;
      const effectiveWidgetTitle =
        processedUpdateData.title ?? existingWidget.title;

      if (isDefined(effectiveConfiguration)) {
        await this.validateConfigurationReferences({
          flatViewMaps: existingFlatViewMaps,
          configuration: effectiveConfiguration,
          previousConfiguration:
            effectiveObjectMetadataId === existingWidget.objectMetadataId
              ? existingWidget.configuration
              : undefined,
          objectMetadataId: effectiveObjectMetadataId,
          widgetTitle: effectiveWidgetTitle,
          workspaceId,
        });
      }
    }

    await this.validateAndRunWidgetMigration({
      workspaceId,
      allFlatEntityOperationByMetadataName: {
        ...relatedRecordsView?.flatEntityOperations,
        pageLayoutWidget: {
          flatEntityToCreate: [],
          flatEntityToUpdate: widgetsToUpdate,
          flatEntityToDelete: [],
        },
      },
      authContext,
      errorMessage:
        'Multiple validation errors occurred while updating page layout widget',
    });

    const recomputedMaps = await this.getFlatPageLayoutWidgetMaps(workspaceId);

    const updatedWidget = findFlatEntityByIdInFlatEntityMapsOrThrow({
      flatEntityId: id,
      flatEntityMaps: recomputedMaps,
    });

    await this.dashboardSyncService.updateLinkedDashboardsUpdatedAtByWidgetId({
      widgetId: id,
      workspaceId,
      updatedAt: new Date(updatedWidget.updatedAt),
    });

    return fromFlatPageLayoutWidgetToPageLayoutWidgetDto(updatedWidget);
  }

  private getExistingWidgetOrThrow(
    id: string,
    flatPageLayoutWidgetMaps: FlatPageLayoutWidgetMaps,
  ): FlatPageLayoutWidget {
    const existingWidget = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: id,
      flatEntityMaps: flatPageLayoutWidgetMaps,
    });

    if (!isDefined(existingWidget) || isDefined(existingWidget.deletedAt)) {
      throw new PageLayoutWidgetException(
        generatePageLayoutWidgetExceptionMessage(
          PageLayoutWidgetExceptionMessageKey.PAGE_LAYOUT_WIDGET_NOT_FOUND,
          id,
        ),
        PageLayoutWidgetExceptionCode.PAGE_LAYOUT_WIDGET_NOT_FOUND,
      );
    }

    return existingWidget;
  }

  async destroy({
    id,
    workspaceId,
  }: {
    id: string;
    workspaceId: string;
  }): Promise<boolean> {
    const existingFlatPageLayoutWidgetMaps =
      await this.getFlatPageLayoutWidgetMaps(workspaceId);

    const flatPageLayoutWidgetToDestroy =
      fromDestroyPageLayoutWidgetInputToFlatPageLayoutWidgetOrThrow({
        destroyPageLayoutWidgetInput: { id },
        flatPageLayoutWidgetMaps: existingFlatPageLayoutWidgetMaps,
      });

    await this.validateAndRunWidgetMigration({
      workspaceId,
      allFlatEntityOperationByMetadataName: {
        pageLayoutWidget: {
          flatEntityToCreate: [],
          flatEntityToUpdate: [],
          flatEntityToDelete: [flatPageLayoutWidgetToDestroy],
        },
      },
      errorMessage:
        'Multiple validation errors occurred while destroying page layout widget',
    });

    await this.dashboardSyncService.updateLinkedDashboardsUpdatedAtByWidgetId({
      widgetId: id,
      workspaceId,
      updatedAt: new Date(),
    });

    return true;
  }
}
