import { msg } from '@lingui/core/macro';
import { type AllMetadataName } from 'twenty-shared/metadata';

import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { PRIVATABLE_ENTITY_NOT_FOUND_CODE } from 'src/engine/permissions/metadata-permissions/constants/privatable-entity-not-found-code.constant';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationActionType } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-action-common.type';

export const buildPrivatableEntityNotFoundFailure = <
  TMetadataName extends AllMetadataName,
>({
  type,
  metadataName,
  universalIdentifier,
}: {
  type: WorkspaceMigrationActionType;
  metadataName: TMetadataName;
  universalIdentifier: string;
}): FailedFlatEntityValidation<
  TMetadataName,
  WorkspaceMigrationActionType
> => ({
  type,
  metadataName,
  errors: [
    {
      code: PRIVATABLE_ENTITY_NOT_FOUND_CODE,
      message: `${metadataName} ${universalIdentifier} not found`,
      userFriendlyMessage: msg`Not found`,
    },
  ],
  flatEntityMinimalInformation: {
    universalIdentifier,
  } as Partial<MetadataFlatEntity<TMetadataName>>,
});
