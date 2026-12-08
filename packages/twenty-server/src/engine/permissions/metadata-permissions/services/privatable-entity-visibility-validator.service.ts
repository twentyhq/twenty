import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { isSystemAuthContext } from 'src/engine/core-modules/auth/guards/is-system-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type WorkspaceMigrationActionType } from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { PRIVATABLE_ENTITY_NOT_FOUND_CODE } from 'src/engine/permissions/metadata-permissions/constants/privatable-entity-not-found-code.constant';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import {
  getPrivatableEntityReferencingOperations,
  type PrivatableEntityReference,
} from 'src/engine/permissions/metadata-permissions/utils/get-privatable-entity-referencing-operations.util';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { MetadataShareReachService } from 'src/engine/permissions/metadata-share/services/metadata-share-reach.service';
import { isShareableMetadataName } from 'src/engine/permissions/metadata-share/utils/is-shareable-metadata-name.util';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

@Injectable()
export class PrivatableEntityVisibilityValidatorService {
  constructor(
    private readonly metadataShareReachService: MetadataShareReachService,
  ) {}

  async validatePrivatableEntitiesVisibleToCaller({
    workspaceId,
    allFlatEntityOperationRecordByMetadataName,
    allFlatEntityMaps,
    authContext,
  }: {
    workspaceId: string;
    allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
    allFlatEntityMaps: Partial<AllFlatEntityMaps>;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<
    FailedFlatEntityValidation<AllMetadataName, WorkspaceMigrationActionType>[]
  > {
    if (!isDefined(authContext) || isSystemAuthContext(authContext)) {
      return [];
    }

    const referencingOperations = getPrivatableEntityReferencingOperations({
      allFlatEntityOperationRecordByMetadataName,
      allFlatEntityMaps,
    });

    const privatableEntityIdsVisibleToCaller =
      await this.findPrivatableEntityIdsVisibleToCaller({
        workspaceId,
        authContext,
        privatableEntityReferences: referencingOperations.flatMap(
          ({ privatableEntityReferences }) => privatableEntityReferences,
        ),
      });

    return referencingOperations.flatMap(
      ({
        type,
        metadataName,
        universalIdentifier,
        privatableEntityReferences,
      }) =>
        privatableEntityReferences.every(({ privatableEntity }) =>
          privatableEntityIdsVisibleToCaller.has(privatableEntity.id),
        )
          ? []
          : [
              {
                type,
                metadataName,
                errors: [
                  {
                    code: PRIVATABLE_ENTITY_NOT_FOUND_CODE,
                    message: `${metadataName} ${universalIdentifier} not found`,
                    userFriendlyMessage: msg`Not found`,
                  },
                ],
                flatEntityMinimalInformation: { universalIdentifier },
              },
            ],
    );
  }

  private async findPrivatableEntityIdsVisibleToCaller({
    workspaceId,
    authContext,
    privatableEntityReferences,
  }: {
    workspaceId: string;
    authContext: WorkspaceAuthContext;
    privatableEntityReferences: PrivatableEntityReference[];
  }): Promise<ReadonlySet<string>> {
    const privatableEntitiesByMetadataName = new Map<
      PrivatableMetadataName,
      (PrivatableEntity & { id: string })[]
    >();

    for (const {
      metadataName,
      privatableEntity,
    } of privatableEntityReferences) {
      privatableEntitiesByMetadataName.set(metadataName, [
        ...(privatableEntitiesByMetadataName.get(metadataName) ?? []),
        privatableEntity,
      ]);
    }

    const privatableEntitiesVisibleToCaller = await Promise.all(
      [...privatableEntitiesByMetadataName].map(
        async ([metadataName, privatableEntities]) =>
          isShareableMetadataName(metadataName)
            ? (
                await this.metadataShareReachService.partitionByVisibilityToCaller(
                  {
                    workspaceId,
                    metadataName,
                    privatableEntities,
                    authContext,
                  },
                )
              ).visible
            : privatableEntities.filter((privatableEntity) =>
                isPrivatableEntityVisibleToCaller({
                  privatableEntity,
                  authContext,
                }),
              ),
      ),
    );

    return new Set(
      privatableEntitiesVisibleToCaller.flat().map(({ id }) => id),
    );
  }
}
