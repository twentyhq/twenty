import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AddCallTimelineActivityTypeCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797867735437-add-call-timeline-activity-type.command';
import { CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-75/constants/call-linked-timeline-activity-type-universal-identifier.constant';
import { CALL_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-75/constants/call-timeline-activity-renderer-universal-identifier.constant';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { type WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const RUN_ON_WORKSPACE_ARGS = {
  workspaceId: SEED_APPLE_WORKSPACE_ID,
  options: {},
  index: 0,
  total: 1,
};

describe('2-75 workspace command - add call timeline activity type (integration)', () => {
  let command: AddCallTimelineActivityTypeCommand;
  let workspaceCacheService: WorkspaceCacheService;

  const findCallLinkedTimelineActivityTypes = async () => {
    const { flatTimelineActivityTypeMaps } =
      await workspaceCacheService.getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatTimelineActivityTypeMaps',
      ]);

    return [
      flatTimelineActivityTypeMaps.byUniversalIdentifier[
        CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER
      ],
    ].filter(isDefined);
  };

  beforeAll(async () => {
    command = getAppProviderByClassName<AddCallTimelineActivityTypeCommand>(
      'AddCallTimelineActivityTypeCommand',
    );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );

    const result =
      await getAppProviderByClassName<WorkspaceMigrationValidateBuildAndRunService>(
        'WorkspaceMigrationValidateBuildAndRunService',
      ).validateBuildAndRunLegacyWorkspaceMigration({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        isSystemBuild: true,
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
        allFlatEntityOperationByMetadataName: {
          timelineActivityType: {
            flatEntityToCreate: [],
            flatEntityToDelete: await findCallLinkedTimelineActivityTypes(),
            flatEntityToUpdate: [],
          },
        },
      });

    expect(result.status).toBe('success');
  });

  afterAll(async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
  });

  it('leaves the type absent on a dry run', async () => {
    await command.runOnWorkspace({
      ...RUN_ON_WORKSPACE_ARGS,
      options: { dryRun: true },
    });

    expect(await findCallLinkedTimelineActivityTypes()).toHaveLength(0);
  });

  it('adds the call type once', async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await findCallLinkedTimelineActivityTypes()).toMatchObject([
      {
        name: 'callLinked',
        action: 'linked',
        isActive: true,
        frontComponentUniversalIdentifier:
          CALL_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIER,
      },
    ]);
  });
});
