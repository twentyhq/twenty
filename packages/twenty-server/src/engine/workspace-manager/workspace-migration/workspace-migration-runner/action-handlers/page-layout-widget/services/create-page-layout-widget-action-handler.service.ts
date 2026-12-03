import { Injectable } from '@nestjs/common';

import {
  type GridPosition,
  PageLayoutTabLayoutMode,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';
import { resolveUniversalRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-relation-identifiers-to-ids.util';
import {
  FlatCreatePageLayoutWidgetAction,
  UniversalCreatePageLayoutWidgetAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-widget/types/workspace-migration-page-layout-widget-action.type';
import { fromUniversalConfigurationToFlatPageLayoutWidgetConfiguration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/page-layout-widget/services/utils/from-universal-configuration-to-flat-page-layout-widget-configuration.util';
import { fromUniversalOverridesToPageLayoutWidgetOverrides } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/page-layout-widget/services/utils/from-universal-overrides-to-page-layout-widget-overrides.util';
import {
  WorkspaceMigrationActionRunnerContext,
  WorkspaceMigrationCreateEntityRunnerArgs,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

const DEFAULT_LEGACY_GRID_POSITION: GridPosition = {
  row: 0,
  column: 0,
  rowSpan: 1,
  columnSpan: 12,
};

@Injectable()
export class CreatePageLayoutWidgetActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'create',
  'pageLayoutWidget',
) {
  constructor() {
    super();
  }

  override async transpileUniversalFlatEntityToFlatEntity({
    action,
    allFlatEntityMaps,
    flatApplication,
    workspaceId,
    universalFlatEntity,
    id,
    preallocatedIdByUniversalIdentifierByMetadataName,
  }: WorkspaceMigrationCreateEntityRunnerArgs<UniversalCreatePageLayoutWidgetAction>): Promise<
    FlatCreatePageLayoutWidgetAction['flatEntities'][number]
  > {
    const { pageLayoutTabId, objectMetadataId } =
      resolveUniversalRelationIdentifiersToIds({
        preallocatedIdByUniversalIdentifierByMetadataName,
        flatEntityMaps: allFlatEntityMaps,
        metadataName: action.metadataName,
        universalForeignKeyValues: universalFlatEntity,
      });

    const configuration =
      fromUniversalConfigurationToFlatPageLayoutWidgetConfiguration({
        universalConfiguration: universalFlatEntity.universalConfiguration,
        flatFieldMetadataMaps: allFlatEntityMaps.flatFieldMetadataMaps,
        flatFrontComponentMaps: allFlatEntityMaps.flatFrontComponentMaps,
        flatViewMaps: allFlatEntityMaps.flatViewMaps,
        flatViewFieldGroupMaps: allFlatEntityMaps.flatViewFieldGroupMaps,
      });

    const overrides = isDefined(universalFlatEntity.universalOverrides)
      ? fromUniversalOverridesToPageLayoutWidgetOverrides({
          universalOverrides: universalFlatEntity.universalOverrides,
          flatPageLayoutTabMaps: allFlatEntityMaps.flatPageLayoutTabMaps,
        })
      : null;

    const emptyUniversalForeignKeyAggregators =
      getUniversalFlatEntityEmptyForeignKeyAggregators({
        metadataName: 'pageLayoutWidget',
      });

    return {
      ...universalFlatEntity,
      configuration,
      overrides,
      pageLayoutTabId,
      objectMetadataId,
      applicationId: flatApplication.id,
      id,
      workspaceId,
      ...emptyUniversalForeignKeyAggregators,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatCreatePageLayoutWidgetAction>,
  ): Promise<void> {
    const { flatAction, queryRunner } = context;

    await this.insertFlatEntitiesInRepository({
      queryRunner,
      flatEntities: flatAction.flatEntities.map((flatEntity) => ({
        ...flatEntity,
        gridPosition: this.getGridPosition(flatEntity),
      })),
    });
  }

  private getGridPosition({
    gridPosition,
    position,
  }: Pick<
    FlatCreatePageLayoutWidgetAction['flatEntities'][number],
    'gridPosition' | 'position'
  >) {
    if (isDefined(gridPosition)) {
      return gridPosition;
    }

    if (position?.layoutMode !== PageLayoutTabLayoutMode.GRID) {
      return DEFAULT_LEGACY_GRID_POSITION;
    }

    return {
      row: position.row,
      column: position.column,
      rowSpan: position.rowSpan,
      columnSpan: position.columnSpan,
    };
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatCreatePageLayoutWidgetAction>,
  ): Promise<void> {
    return;
  }
}
