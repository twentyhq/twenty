import { Test } from '@nestjs/testing';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { AddCallTimelineActivityTypeCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796901767897-add-call-timeline-activity-type.command';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { STANDARD_TIMELINE_ACTIVITY_TYPE_DEFINITIONS } from 'src/engine/metadata-modules/timeline-activity-type/constants/standard-timeline-activity-type-definitions.constant';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const WORKSPACE_ID = '00000000-0000-4000-8000-000000000001';
const STANDARD_APPLICATION_ID = '00000000-0000-4000-8000-000000000002';
const CALL_LINKED_TYPE_UNIVERSAL_IDENTIFIER =
  '20202020-0d1a-4f0e-8a55-1c0a2f0a2c13';

const CALL_OBJECTS = {
  [STANDARD_OBJECTS.timelineActivity.universalIdentifier]: {},
  [STANDARD_OBJECTS.call.universalIdentifier]: {},
};

const CALL_FIELDS = {
  [STANDARD_OBJECTS.call.fields.callTargets.universalIdentifier]: {},
  [STANDARD_OBJECTS.call.fields.startedAt.universalIdentifier]: {},
};

const buildCommand = async ({
  flatObjects = CALL_OBJECTS,
  flatFields = CALL_FIELDS,
  flatTimelineActivityTypes = {},
  migrationResult = { status: 'success' },
}: {
  flatObjects?: Record<string, object>;
  flatFields?: Record<string, object>;
  flatTimelineActivityTypes?: Record<string, object>;
  migrationResult?: { status: 'success' | 'fail' };
}) => {
  const validateBuildAndRunLegacyWorkspaceMigration = jest
    .fn()
    .mockResolvedValue(migrationResult);
  const findStandardApplication = jest.fn().mockResolvedValue({
    twentyStandardFlatApplication: { id: STANDARD_APPLICATION_ID },
  });
  const module = await Test.createTestingModule({
    providers: [
      AddCallTimelineActivityTypeCommand,
      { provide: WorkspaceIteratorService, useValue: {} },
      {
        provide: ApplicationService,
        useValue: {
          findWorkspaceTwentyStandardAndCustomApplicationOrThrow:
            findStandardApplication,
        },
      },
      {
        provide: WorkspaceCacheService,
        useValue: {
          getOrRecompute: jest.fn().mockResolvedValue({
            flatFieldMetadataMaps: { byUniversalIdentifier: flatFields },
            flatObjectMetadataMaps: { byUniversalIdentifier: flatObjects },
            flatTimelineActivityTypeMaps: {
              byUniversalIdentifier: flatTimelineActivityTypes,
            },
          }),
        },
      },
      {
        provide: WorkspaceMigrationValidateBuildAndRunService,
        useValue: { validateBuildAndRunLegacyWorkspaceMigration },
      },
    ],
  }).compile();

  return {
    command: module.get(AddCallTimelineActivityTypeCommand),
    findStandardApplication,
    validateBuildAndRunLegacyWorkspaceMigration,
  };
};

const runCommand = ({
  command,
  dryRun = false,
}: {
  command: AddCallTimelineActivityTypeCommand;
  dryRun?: boolean;
}) =>
  command.runOnWorkspace({
    workspaceId: WORKSPACE_ID,
    options: { dryRun },
    index: 0,
    total: 1,
  });

describe('AddCallTimelineActivityTypeCommand', () => {
  it('should create the call timeline type routed through call targets', async () => {
    const { command, validateBuildAndRunLegacyWorkspaceMigration } =
      await buildCommand({});

    await runCommand({ command });

    expect(validateBuildAndRunLegacyWorkspaceMigration).toHaveBeenCalledTimes(
      1,
    );
    expect(validateBuildAndRunLegacyWorkspaceMigration).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        isSystemBuild: true,
        allFlatEntityOperationByMetadataName: {
          timelineActivityType: {
            flatEntityToCreate: [
              expect.objectContaining({
                universalIdentifier: CALL_LINKED_TYPE_UNIVERSAL_IDENTIFIER,
                applicationId: STANDARD_APPLICATION_ID,
                name: 'callLinked',
                action: 'linked',
                objectUniversalIdentifier:
                  STANDARD_OBJECTS.call.universalIdentifier,
                targetRelationFieldUniversalIdentifier:
                  STANDARD_OBJECTS.call.fields.callTargets.universalIdentifier,
                happensAtFieldUniversalIdentifier:
                  STANDARD_OBJECTS.call.fields.startedAt.universalIdentifier,
                isActive: true,
              }),
            ],
            flatEntityToDelete: [],
            flatEntityToUpdate: [],
          },
        },
      }),
    );
  });

  it('should match the standard definition new workspaces get', async () => {
    const { command, validateBuildAndRunLegacyWorkspaceMigration } =
      await buildCommand({});

    await runCommand({ command });

    const standardDefinition = STANDARD_TIMELINE_ACTIVITY_TYPE_DEFINITIONS.find(
      ({ universalIdentifier }) =>
        universalIdentifier === CALL_LINKED_TYPE_UNIVERSAL_IDENTIFIER,
    );
    const [createdType] =
      validateBuildAndRunLegacyWorkspaceMigration.mock.calls[0][0]
        .allFlatEntityOperationByMetadataName.timelineActivityType
        .flatEntityToCreate;

    expect(createdType).toMatchObject({
      name: standardDefinition?.name,
      label: standardDefinition?.label.message,
      icon: standardDefinition?.icon,
      targetRelationFieldUniversalIdentifier:
        standardDefinition?.targetRelationFieldUniversalIdentifier,
      happensAtFieldUniversalIdentifier:
        standardDefinition?.happensAtFieldUniversalIdentifier,
    });
  });

  it('should do nothing when standard sync already created the type', async () => {
    const {
      command,
      findStandardApplication,
      validateBuildAndRunLegacyWorkspaceMigration,
    } = await buildCommand({
      flatTimelineActivityTypes: {
        [CALL_LINKED_TYPE_UNIVERSAL_IDENTIFIER]: {},
      },
    });

    await runCommand({ command });

    expect(findStandardApplication).not.toHaveBeenCalled();
    expect(validateBuildAndRunLegacyWorkspaceMigration).not.toHaveBeenCalled();
  });

  it('should skip workspaces without the call objects', async () => {
    const { command, validateBuildAndRunLegacyWorkspaceMigration } =
      await buildCommand({
        flatObjects: {
          [STANDARD_OBJECTS.timelineActivity.universalIdentifier]: {},
        },
      });

    await runCommand({ command });

    expect(validateBuildAndRunLegacyWorkspaceMigration).not.toHaveBeenCalled();
  });

  it('should write nothing on a dry run', async () => {
    const { command, validateBuildAndRunLegacyWorkspaceMigration } =
      await buildCommand({});

    await runCommand({ command, dryRun: true });

    expect(validateBuildAndRunLegacyWorkspaceMigration).not.toHaveBeenCalled();
  });

  it('should fail the upgrade when metadata creation fails', async () => {
    const { command } = await buildCommand({
      migrationResult: { status: 'fail' },
    });

    await expect(runCommand({ command })).rejects.toThrow(
      'Failed to add call timeline activity type',
    );
  });
});
