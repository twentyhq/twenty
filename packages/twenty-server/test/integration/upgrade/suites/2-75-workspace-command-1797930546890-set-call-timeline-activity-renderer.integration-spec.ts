import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/timeline';
import { isDefined } from 'twenty-shared/utils';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type SetCallTimelineActivityRendererCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797930546890-set-call-timeline-activity-renderer.command';
import { CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER } from 'src/database/commands/upgrade-version-command/2-75/constants/call-linked-timeline-activity-type-universal-identifier.constant';
import { type FlatTimelineActivityType } from 'src/engine/metadata-modules/flat-timeline-activity-type/types/flat-timeline-activity-type.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { type WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const RUN_ON_WORKSPACE_ARGS = {
  workspaceId: SEED_APPLE_WORKSPACE_ID,
  options: {},
  index: 0,
  total: 1,
};

describe('2-75 workspace command - set call timeline activity renderer (integration)', () => {
  let command: SetCallTimelineActivityRendererCommand;
  let workspaceCacheService: WorkspaceCacheService;

  const findCallLinkedTimelineActivityType = async () => {
    const { flatTimelineActivityTypeMaps } =
      await workspaceCacheService.getOrRecompute(SEED_APPLE_WORKSPACE_ID, [
        'flatTimelineActivityTypeMaps',
      ]);

    return flatTimelineActivityTypeMaps.byUniversalIdentifier[
      CALL_LINKED_TIMELINE_ACTIVITY_TYPE_UNIVERSAL_IDENTIFIER
    ];
  };

  const updateCallLinkedTimelineActivityType = async (
    callLinkedTimelineActivityType: FlatTimelineActivityType,
  ) => {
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
            flatEntityToDelete: [],
            flatEntityToUpdate: [callLinkedTimelineActivityType],
          },
        },
      });

    expect(result.status).toBe('success');
  };

  beforeAll(async () => {
    command = getAppProviderByClassName<SetCallTimelineActivityRendererCommand>(
      'SetCallTimelineActivityRendererCommand',
    );
    workspaceCacheService = getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    );

    const callLinkedTimelineActivityType =
      await findCallLinkedTimelineActivityType();

    if (!isDefined(callLinkedTimelineActivityType)) {
      throw new Error(
        'The seeded workspace has no call timeline activity type',
      );
    }

    await updateCallLinkedTimelineActivityType({
      ...callLinkedTimelineActivityType,
      frontComponentUniversalIdentifier: null,
    });
  });

  afterAll(async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
  });

  it('leaves the renderer unset on a dry run', async () => {
    await command.runOnWorkspace({
      ...RUN_ON_WORKSPACE_ARGS,
      options: { dryRun: true },
    });

    expect(await findCallLinkedTimelineActivityType()).toMatchObject({
      frontComponentUniversalIdentifier: null,
    });
  });

  it('sets the call renderer and is idempotent', async () => {
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);
    await command.runOnWorkspace(RUN_ON_WORKSPACE_ARGS);

    expect(await findCallLinkedTimelineActivityType()).toMatchObject({
      name: 'callLinked',
      frontComponentUniversalIdentifier:
        STANDARD_TIMELINE_ACTIVITY_RENDERER_UNIVERSAL_IDENTIFIERS.call,
    });
  });
});
