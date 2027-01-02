import { type AllMetadataName } from 'twenty-shared/metadata';

import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import {
  type MetadataUniversalWorkspaceMigrationAction,
  type WorkspaceMigrationActionType,
} from 'src/engine/metadata-modules/flat-entity/types/metadata-workspace-migration-action.type';
import { type FailedFlatEntityValidation } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type FlatEntityCreationValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-creation-validation-args.type';
import { type FlatEntityUpdateValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-update-validation-args.type';
import { type UniversalFlatEntityValidationArgs } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/universal-flat-entity-validation-args.type';

type FlatEntityValidationOutcome<
  TMetadataName extends AllMetadataName,
  TActionType extends WorkspaceMigrationActionType,
> =
  | FailedFlatEntityValidation<TMetadataName, TActionType>
  | Promise<FailedFlatEntityValidation<TMetadataName, TActionType>>;

export type FlatEntityValidator<TMetadataName extends AllMetadataName> = {
  validateCreation(
    args: FlatEntityCreationValidationArgs<TMetadataName>,
  ): FlatEntityValidationOutcome<TMetadataName, 'create'>;
  validateDeletion(
    args: UniversalFlatEntityValidationArgs<TMetadataName>,
  ): FlatEntityValidationOutcome<TMetadataName, 'delete'>;
  validateUpdate(
    args: FlatEntityUpdateValidationArgs<TMetadataName>,
  ): FlatEntityValidationOutcome<TMetadataName, 'update'>;
  getAdditionalCreateActionProperties?(): Partial<
    MetadataUniversalWorkspaceMigrationAction<TMetadataName, 'create'>
  >;
  getAdditionalUpdateActionProperties?(
    args: FlatEntityUpdateValidationArgs<TMetadataName>,
  ): Partial<
    MetadataUniversalWorkspaceMigrationAction<TMetadataName, 'update'>
  >;
  getSourceUniversalIdentifiers?(
    universalFlatEntity: MetadataUniversalFlatEntity<TMetadataName>,
  ): string[];
};
