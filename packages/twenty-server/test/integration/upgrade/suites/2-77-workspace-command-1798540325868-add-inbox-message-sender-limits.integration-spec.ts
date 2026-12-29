import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AddInboxMessageSenderLimitsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798540325868-add-inbox-message-sender-limits.command';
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
const SENDER_LIMITS_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.inboxMessage.fields.senderLimits.universalIdentifier;

describe('2-77 workspace command - add inbox message sender limits (integration)', () => {
  let command: AddInboxMessageSenderLimitsCommand;
  let workspaceCacheService: WorkspaceCacheService;

  const findSenderLimitsMetadata = async () => {
    const { flatFieldMetadataMaps } =
      await workspaceCacheService.getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatFieldMetadataMaps',
      ]);
    const columns: { is_nullable: string }[] =
      await global.testDataSource.query(
        `SELECT is_nullable FROM information_schema.columns
         WHERE table_schema = $1 AND table_name = 'inboxMessage'
           AND column_name = 'senderLimits'`,
        [SCHEMA],
      );

    return {
      hasField: isDefined(
        flatFieldMetadataMaps.byUniversalIdentifier[
          SENDER_LIMITS_FIELD_UNIVERSAL_IDENTIFIER
        ],
      ),
      columns,
    };
  };

  const removeSenderLimitsField = async () => {
    const { flatFieldMetadataMaps } =
      await workspaceCacheService.getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatFieldMetadataMaps',
      ]);
    const senderLimitsField =
      flatFieldMetadataMaps.byUniversalIdentifier[
        SENDER_LIMITS_FIELD_UNIVERSAL_IDENTIFIER
      ];

    if (!isDefined(senderLimitsField)) {
      return;
    }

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
            flatEntityToDelete: [senderLimitsField],
            flatEntityToUpdate: [],
          },
        },
      });

    expect(result.status).toBe('success');
  };

  beforeAll(async () => {
    command = getAppProviderByClassName<AddInboxMessageSenderLimitsCommand>(
      'AddInboxMessageSenderLimitsCommand',
    );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );

    await removeSenderLimitsField();
  });

  afterAll(async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
  });

  it('leaves the field absent on a dry run', async () => {
    await command.runOnWorkspace({
      ...RUN_ON_WORKSPACE_ARGS,
      options: { dryRun: true },
    });

    expect(await findSenderLimitsMetadata()).toEqual({
      hasField: false,
      columns: [],
    });
  });

  it('adds a nullable column, so existing messages keep no limits', async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await findSenderLimitsMetadata()).toEqual({
      hasField: true,
      columns: [{ is_nullable: 'YES' }],
    });
  });

  it('does nothing when the field already exists', async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await findSenderLimitsMetadata()).toEqual({
      hasField: true,
      columns: [{ is_nullable: 'YES' }],
    });
  });
});
