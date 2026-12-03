import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { WorkspaceMigrationRunnerActionHandler } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/interfaces/workspace-migration-runner-action-handler-service.interface';

import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { resolveUniversalUpdateRelationIdentifiersToIds } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-universal-update-relation-identifiers-to-ids.util';
import { fromUniversalWidgetAvailabilityToFrontComponentWidgetAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/front-component/services/utils/from-universal-widget-availability-to-front-component-widget-availability.util';
import {
  FlatUpdateFrontComponentAction,
  UniversalUpdateFrontComponentAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/front-component/types/workspace-migration-front-component-action.type';
import { WorkspaceMigrationActionRunnerArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/workspace-migration-action-runner-args.type';

@Injectable()
export class UpdateFrontComponentActionHandlerService extends WorkspaceMigrationRunnerActionHandler(
  'update',
  'frontComponent',
) {
  override async transpileUniversalActionToFlatAction(
    context: WorkspaceMigrationActionRunnerArgs<UniversalUpdateFrontComponentAction>,
  ): Promise<FlatUpdateFrontComponentAction> {
    const { action, allFlatEntityMaps } = context;

    const flatFrontComponent = findFlatEntityByUniversalIdentifierOrThrow({
      flatEntityMaps: allFlatEntityMaps.flatFrontComponentMaps,
      universalIdentifier: action.universalIdentifier,
    });

    const { universalWidgetAvailability, ...updateWithResolvedForeignKeys } =
      resolveUniversalUpdateRelationIdentifiersToIds({
        metadataName: 'frontComponent',
        universalUpdate: action.update,
        allFlatEntityMaps,
      });

    const update = isDefined(universalWidgetAvailability)
      ? {
          ...updateWithResolvedForeignKeys,
          widgetAvailability:
            fromUniversalWidgetAvailabilityToFrontComponentWidgetAvailability({
              universalWidgetAvailability,
              flatObjectMetadataMaps: allFlatEntityMaps.flatObjectMetadataMaps,
            }),
        }
      : updateWithResolvedForeignKeys;

    return {
      type: 'update',
      metadataName: 'frontComponent',
      entityId: flatFrontComponent.id,
      update,
    };
  }
}
