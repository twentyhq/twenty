import { Injectable } from '@nestjs/common';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { resolveUniversalUpdateRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-update-relation-identifiers-to-ids.util';
import {
  FlatUpdateViewAction,
  UniversalUpdateViewAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view/types/workspace-migration-view-action.type';
import { fromUniversalOverridesToViewOverrides } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/view/services/utils/from-universal-overrides-to-view-overrides.util';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class UpdateViewActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'update',
  'view',
) {
  constructor() {
    super();
  }

  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalUpdateViewAction>,
  ): Promise<FlatUpdateViewAction> {
    const { action, allFlatEntityMaps } = context;

    const flatView = findFlatEntityByUniversalIdentifierOrThrow({
      flatEntityMaps: allFlatEntityMaps.flatViewMaps,
      universalIdentifier: action.universalIdentifier,
    });

    const { universalOverrides, ...updateWithResolvedForeignKeys } =
      resolveUniversalUpdateRelationIdentifiersToIds({
        metadataName: 'view',
        universalUpdate: action.update,
        allFlatEntityMaps,
      });

    const update =
      universalOverrides === undefined
        ? updateWithResolvedForeignKeys
        : universalOverrides === null
          ? { ...updateWithResolvedForeignKeys, overrides: null }
          : {
              ...updateWithResolvedForeignKeys,
              overrides: fromUniversalOverridesToViewOverrides({
                universalOverrides,
                flatFieldMetadataMaps: allFlatEntityMaps.flatFieldMetadataMaps,
              }),
            };

    return {
      type: 'update',
      metadataName: 'view',
      entityId: flatView.id,
      update,
    };
  }
}
