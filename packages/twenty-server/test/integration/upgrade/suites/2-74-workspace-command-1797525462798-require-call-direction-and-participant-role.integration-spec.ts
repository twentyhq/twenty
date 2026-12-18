import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { type RequireCallDirectionAndParticipantRoleCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797525462798-require-call-direction-and-participant-role.command';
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

describe('Require call direction and participant role', () => {
  const getFields = async () => {
    const { flatFieldMetadataMaps } =
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, ['flatFieldMetadataMaps']);

    return [
      STANDARD_OBJECTS.call.fields.direction,
      STANDARD_OBJECTS.callParticipant.fields.role,
    ].map(({ universalIdentifier }) =>
      findFlatEntityByUniversalIdentifierOrThrow<FlatFieldMetadata>({
        flatEntityMaps: flatFieldMetadataMaps,
        universalIdentifier,
      }),
    );
  };

  const readCalls = () =>
    global.testDataSource.query(
      `SELECT c.id, c.direction, c.status, p.id AS "participantId", p.role
       FROM ${SCHEMA}."call" c
       JOIN ${SCHEMA}."callParticipant" p ON p."callId" = c.id
       ORDER BY c.id, p.id`,
    );

  it('removes both defaults once, preserving the existing calls and participants', async () => {
    const command =
      getAppProviderByClassName<RequireCallDirectionAndParticipantRoleCommand>(
        'RequireCallDirectionAndParticipantRoleCommand',
      );
    const calls = await readCalls();
    const [direction, role] = await getFields();

    expect(direction).toMatchObject({ defaultValue: null, isNullable: false });
    expect(role).toMatchObject({ defaultValue: null, isNullable: false });

    const result =
      await getAppProviderByClassName<WorkspaceMigrationValidateBuildAndRunService>(
        'WorkspaceMigrationValidateBuildAndRunService',
      ).validateBuildAndRunLegacyWorkspaceMigration({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        shouldDeferActions: false,
        isSystemBuild: true,
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        allFlatEntityOperationByMetadataName: {
          fieldMetadata: {
            flatEntityToCreate: [],
            flatEntityToDelete: [],
            flatEntityToUpdate: [
              { ...direction, defaultValue: "'INBOUND'" },
              { ...role, defaultValue: "'FROM'" },
            ],
          },
        },
      });

    expect(result.status).toBe('success');

    try {
      await command.runOnWorkspace({
        ...RUN_ON_WORKSPACE_ARGS,
        options: { dryRun: true },
      });
      expect((await getFields()).map((field) => field.defaultValue)).toEqual([
        "'INBOUND'",
        "'FROM'",
      ]);
    } finally {
      await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
    }

    const updated = await getFields();

    expect(updated.map((field) => field.defaultValue)).toEqual([null, null]);
    expect(
      await global.testDataSource.query(
        `SELECT column_name, column_default, is_nullable
         FROM information_schema.columns
         WHERE table_schema = $1 AND (table_name, column_name) IN
           (('call', 'direction'), ('callParticipant', 'role'))
         ORDER BY column_name`,
        [SCHEMA],
      ),
    ).toEqual([
      { column_name: 'direction', column_default: null, is_nullable: 'NO' },
      { column_name: 'role', column_default: null, is_nullable: 'NO' },
    ]);

    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await getFields()).toEqual(updated);
    expect(await readCalls()).toEqual(calls);
  });
});
