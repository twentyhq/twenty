import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AddMessageIsEditedCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797455735148-add-message-is-edited.command';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { type WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const RUN_ON_WORKSPACE_ARGS = {
  workspaceId: SEED_APPLE_WORKSPACE_ID,
  options: {},
  index: 0,
  total: 1,
};
const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const IS_EDITED_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.message.fields.isEdited.universalIdentifier;

describe('2-74 workspace command - add message isEdited (integration)', () => {
  let command: AddMessageIsEditedCommand;
  let workspaceCacheService: WorkspaceCacheService;

  const findIsEditedMetadata = async () => {
    const { flatFieldMetadataMaps } =
      await workspaceCacheService.getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatFieldMetadataMaps',
      ]);
    const columns: { is_nullable: string }[] =
      await global.testDataSource.query(
        `SELECT is_nullable FROM information_schema.columns
         WHERE table_schema = $1 AND table_name = 'message'
           AND column_name = 'isEdited'`,
        [SCHEMA],
      );

    return {
      hasField: isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[
          IS_EDITED_FIELD_UNIVERSAL_IDENTIFIER
        ],
      ),
      columns,
    };
  };

  const removeIsEditedField = async () => {
    const { flatFieldMetadataMaps } =
      await workspaceCacheService.getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatFieldMetadataMaps',
      ]);
    const result =
      await getAppProviderByClassName<WorkspaceMigrationValidateBuildAndRunService>(
        'WorkspaceMigrationValidateBuildAndRunService',
      ).validateBuildAndRunLegacyWorkspaceMigration({
        shouldDeferActions: false,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        isSystemBuild: true,
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        allFlatEntityOperationByMetadataName: {
          fieldMetadata: {
            flatEntityToCreate: [],
            flatEntityToDelete: [
              findFlatEntityByUniversalIdentifierOrThrow<FlatFieldMetadata>({
                flatEntityMaps: flatFieldMetadataMaps,
                universalIdentifier: IS_EDITED_FIELD_UNIVERSAL_IDENTIFIER,
              }),
            ],
            flatEntityToUpdate: [],
          },
        },
      });

    expect(result.status).toBe('success');
  };

  beforeAll(async () => {
    command = getAppProviderByClassName<AddMessageIsEditedCommand>(
      'AddMessageIsEditedCommand',
    );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );

    await removeIsEditedField();
  });

  afterAll(async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
  });

  it('leaves the field absent on a dry run', async () => {
    await command.runOnWorkspace({
      ...RUN_ON_WORKSPACE_ARGS,
      options: { dryRun: true },
    });

    expect(await findIsEditedMetadata()).toEqual({
      hasField: false,
      columns: [],
    });
  });

  it('adds a non-nullable column where existing messages start unedited', async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await findIsEditedMetadata()).toEqual({
      hasField: true,
      columns: [{ is_nullable: 'NO' }],
    });
    expect(
      await global.testDataSource.query(
        `SELECT DISTINCT "isEdited" FROM ${SCHEMA}."message"`,
      ),
    ).toEqual([{ isEdited: false }]);
  });

  it('does nothing when the field already exists', async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await findIsEditedMetadata()).toEqual({
      hasField: true,
      columns: [{ is_nullable: 'NO' }],
    });
  });
});
