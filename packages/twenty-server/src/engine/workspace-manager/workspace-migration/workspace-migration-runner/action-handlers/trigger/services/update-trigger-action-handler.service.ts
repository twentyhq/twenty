import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { TriggerEntity } from 'src/engine/metadata-modules/trigger/entities/trigger.entity';
import { resolveUniversalUpdateRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-update-relation-identifiers-to-ids.util';
import {
  FlatUpdateTriggerAction,
  UniversalUpdateTriggerAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/trigger/types/workspace-migration-trigger-action.type';
import { fromUniversalTriggerSettingsToTriggerSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/trigger/services/utils/from-universal-trigger-settings-to-trigger-settings.util';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class UpdateTriggerActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'update',
  'trigger',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalUpdateTriggerAction>,
  ): Promise<FlatUpdateTriggerAction> {
    const { action, allFlatEntityMaps } = context;

    const flatTrigger = findFlatEntityByUniversalIdentifierOrThrow({
      flatEntityMaps: allFlatEntityMaps.flatTriggerMaps,
      universalIdentifier: action.universalIdentifier,
    });

    const { universalSettings, ...updateWithResolvedForeignKeys } =
      resolveUniversalUpdateRelationIdentifiersToIds({
        metadataName: 'trigger',
        universalUpdate: action.update,
        allFlatEntityMaps,
      });

    const update = isDefined(universalSettings)
      ? {
          ...updateWithResolvedForeignKeys,
          settings: fromUniversalTriggerSettingsToTriggerSettings({
            universalSettings,
            flatObjectMetadataMaps: allFlatEntityMaps.flatObjectMetadataMaps,
            flatFieldMetadataMaps: allFlatEntityMaps.flatFieldMetadataMaps,
          }),
        }
      : updateWithResolvedForeignKeys;

    return {
      type: 'update',
      metadataName: 'trigger',
      entityId: flatTrigger.id,
      update,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatUpdateTriggerAction>,
  ): Promise<void> {
    const { flatAction, queryRunner, workspaceId } = context;
    const { entityId, update } = flatAction;

    const triggerRepository =
      queryRunner.manager.getRepository<TriggerEntity>(TriggerEntity);

    await triggerRepository.update({ id: entityId, workspaceId }, update);
  }

  async executeForWorkspaceSchema(
    _context: WorkspaceMigrationActionRunnerContext<FlatUpdateTriggerAction>,
  ): Promise<void> {
    return;
  }
}
