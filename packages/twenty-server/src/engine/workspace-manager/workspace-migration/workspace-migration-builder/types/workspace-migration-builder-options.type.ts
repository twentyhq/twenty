import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type FlatApplicationCacheMaps } from 'src/engine/core-modules/application/types/flat-application-cache-maps.type';
import { type UniversalIdentifiersSharedWithCallerByMetadataName } from 'src/engine/permissions/metadata-share/types/universal-identifiers-shared-with-caller-by-metadata-name.type';
import { type InferDeletionFromMissingEntities } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/infer-deletion-from-missing-entities.type';

export type WorkspaceMigrationBuilderOptions = {
  inferDeletionFromMissingEntities?: InferDeletionFromMissingEntities;
  isSystemBuild: boolean;
  applicationUniversalIdentifier: string;
  applicationDefaultRoleUniversalIdentifier?: string;
  isMarketplaceApplication?: boolean;
  excludedViewReferenceUniversalIdentifiers?: ReadonlySet<string>;
  authContext?: WorkspaceAuthContext;
  cascadeDeletionParentByUniversalIdentifier?: Record<string, string>;
  universalIdentifiersSharedWithCallerByMetadataName?: UniversalIdentifiersSharedWithCallerByMetadataName;
};

// The migration runner resolves the workspace Custom application and the application maps for every build.
export type WorkspaceMigrationValidationBuildOptions =
  WorkspaceMigrationBuilderOptions & {
    workspaceCustomApplicationUniversalIdentifier: string;
    flatApplicationMaps: FlatApplicationCacheMaps;
  };
