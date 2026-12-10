import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AddChatUnreadMessageCountCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796914028000-add-chat-unread-message-count.command';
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
const UNREAD_MESSAGE_COUNT_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.agentChatThreadParticipant.fields.unreadMessageCount
    .universalIdentifier;

describe('2-72 workspace command - add chat unread message count (integration)', () => {
  let command: AddChatUnreadMessageCountCommand;
  let workspaceCacheService: WorkspaceCacheService;

  const findUnreadMessageCountMetadata = async () => {
    const { flatFieldMetadataMaps } =
      await workspaceCacheService.getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatFieldMetadataMaps',
      ]);
    const columns: { is_nullable: string }[] =
      await global.testDataSource.query(
        `SELECT is_nullable FROM information_schema.columns
         WHERE table_schema = $1 AND table_name = 'inboxThreadParticipant'
           AND column_name = 'unreadMessageCount'`,
        [SCHEMA],
      );

    return {
      hasField: isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[
          UNREAD_MESSAGE_COUNT_FIELD_UNIVERSAL_IDENTIFIER
        ],
      ),
      columns,
    };
  };

  const removeUnreadMessageCountField = async () => {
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
                universalIdentifier:
                  UNREAD_MESSAGE_COUNT_FIELD_UNIVERSAL_IDENTIFIER,
              }),
            ],
            flatEntityToUpdate: [],
          },
        },
      });

    expect(result.status).toBe('success');
  };

  beforeAll(async () => {
    command = getAppProviderByClassName<AddChatUnreadMessageCountCommand>(
      'AddChatUnreadMessageCountCommand',
    );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );

    await removeUnreadMessageCountField();
  });

  afterAll(async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
  });

  it('leaves the field absent on a dry run', async () => {
    await command.runOnWorkspace({
      ...RUN_ON_WORKSPACE_ARGS,
      options: { dryRun: true },
    });

    expect(await findUnreadMessageCountMetadata()).toEqual({
      hasField: false,
      columns: [],
    });
  });

  it('adds a nullable column where existing participants start unknown', async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await findUnreadMessageCountMetadata()).toEqual({
      hasField: true,
      columns: [{ is_nullable: 'YES' }],
    });
    expect(
      await global.testDataSource.query(
        `SELECT DISTINCT "unreadMessageCount" FROM ${SCHEMA}."inboxThreadParticipant"`,
      ),
    ).toEqual([{ unreadMessageCount: null }]);
  });

  it('does nothing when the field already exists', async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await findUnreadMessageCountMetadata()).toEqual({
      hasField: true,
      columns: [{ is_nullable: 'YES' }],
    });
  });
});
