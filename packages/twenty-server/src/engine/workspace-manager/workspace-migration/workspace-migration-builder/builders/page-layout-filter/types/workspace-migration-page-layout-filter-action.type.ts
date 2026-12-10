import { type BaseFlatCreateWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-flat-create-workspace-migration-action.type';
import { type BaseFlatDeleteWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-flat-delete-workspace-migration-action.type';
import { type BaseFlatUpdateWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-flat-update-workspace-migration-action.type';
import { type BaseUniversalCreateWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-universal-create-workspace-migration-action.type';
import { type BaseUniversalDeleteWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-universal-delete-workspace-migration-action.type';
import { type BaseUniversalUpdateWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-universal-update-workspace-migration-action.type';

export type FlatCreatePageLayoutFilterAction =
  BaseFlatCreateWorkspaceMigrationAction<'pageLayoutFilter'>;

export type UniversalCreatePageLayoutFilterAction =
  BaseUniversalCreateWorkspaceMigrationAction<'pageLayoutFilter'>;

export type FlatUpdatePageLayoutFilterAction =
  BaseFlatUpdateWorkspaceMigrationAction<'pageLayoutFilter'>;

export type UniversalUpdatePageLayoutFilterAction =
  BaseUniversalUpdateWorkspaceMigrationAction<'pageLayoutFilter'>;

export type UniversalDeletePageLayoutFilterAction =
  BaseUniversalDeleteWorkspaceMigrationAction<'pageLayoutFilter'>;

export type FlatDeletePageLayoutFilterAction =
  BaseFlatDeleteWorkspaceMigrationAction<'pageLayoutFilter'>;
