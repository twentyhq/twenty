import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { PageLayoutFilterBindingEntity } from 'src/engine/metadata-modules/page-layout-filter-binding/entities/page-layout-filter-binding.entity';
import { resolveUniversalUpdateRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-update-relation-identifiers-to-ids.util';
import {
  FlatUpdatePageLayoutFilterBindingAction,
  UniversalUpdatePageLayoutFilterBindingAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter-binding/types/workspace-migration-page-layout-filter-binding-action.type';
import {
  WorkspaceMigrationActionExecutionException,
  WorkspaceMigrationActionExecutionExceptionCode,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/exceptions/workspace-migration-action-execution.exception';
import {
  WorkspaceMigrationActionRunnerArgs,
  WorkspaceMigrationActionRunnerContext,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class UpdatePageLayoutFilterBindingActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'update',
  'pageLayoutFilterBinding',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalUpdatePageLayoutFilterBindingAction>,
  ): Promise<FlatUpdatePageLayoutFilterBindingAction> {
    const { action, allFlatEntityMaps } = context;

    const flatPageLayoutFilterBinding =
      findFlatEntityByUniversalIdentifierOrThrow({
        flatEntityMaps: allFlatEntityMaps.flatPageLayoutFilterBindingMaps,
        universalIdentifier: action.universalIdentifier,
      });

    const update = resolveUniversalUpdateRelationIdentifiersToIds({
      metadataName: 'pageLayoutFilterBinding',
      universalUpdate: action.update,
      allFlatEntityMaps,
    });

    return {
      type: 'update',
      metadataName: 'pageLayoutFilterBinding',
      entityId: flatPageLayoutFilterBinding.id,
      update,
    };
  }

  async executeForMetadata(
    context: WorkspaceMigrationActionRunnerContext<FlatUpdatePageLayoutFilterBindingAction>,
  ): Promise<void> {
    const { flatActions, queryRunner, workspaceId } = context;

    for (const flatAction of flatActions) {
      const { entityId, update } = flatAction;

      const pageLayoutFilterBindingRepository =
        queryRunner.manager.getRepository<PageLayoutFilterBindingEntity>(
          PageLayoutFilterBindingEntity,
        );

      const { affected } = await pageLayoutFilterBindingRepository.update(
        { id: entityId, workspaceId },
        update,
      );

      if (affected === 0) {
        throw new WorkspaceMigrationActionExecutionException({
          code: WorkspaceMigrationActionExecutionExceptionCode.FLAT_ENTITY_NOT_FOUND,
          message: `Filter binding ${entityId} was removed before it could be updated`,
        });
      }
    }
  }
}
